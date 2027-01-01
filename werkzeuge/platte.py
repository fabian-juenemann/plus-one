# SPDX-License-Identifier: Apache-2.0
# Die Lizenz betrifft den Werkzeugcode. Die Rechte an Eingaben verbleiben bei den jeweiligen Urhebern.
"""Lokaler Import von Stereo oder drei gleich langen Stems für das MIX1-Deck."""
import argparse
from contextlib import ExitStack
import hashlib
import json
import math
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile
import unicodedata
import wave

for name in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[name] = "1"

try:
    import numpy as np
except ImportError:
    np = None

FORMAT = "PlusOne-Eigenmusik-1"
SR, H, N = 48000, 1536, 4096
MAX = SR * 900
HEADER = struct.Struct("<4sIfI")
DOOR = 1413623858
STEMS = ("schlagzeug", "bass", "rest")
PULSE = ("kick", "klatsche", "hihat", "bass", "stimme")
FORMATE = {".wav": "wav", ".flac": "flac", ".mp3": "mp3", ".ogg": "ogg", ".opus": "ogg"}
RAEUME = ("barn", "elise-indoor", "elise-yard", "waterbridge", "globe", "trezor", "rombus",
          "housegarden", "kstreet", "kisskat", "berghall", "sunrise")


def fordere(ok, was):
    if not ok:
        raise ValueError(was)


def sha(daten):
    return hashlib.sha256(daten).hexdigest()


def jsonbytes(obj):
    return (json.dumps(obj, ensure_ascii=False, sort_keys=True, allow_nan=False,
                       separators=(",", ":"))+"\n").encode()


def dateien(name):
    fordere(isinstance(name, str) and re.fullmatch(r"eigen-[a-z0-9]+(?:-[a-z0-9]+)*", name)
            and len(name) <= 64, "Neue ID eigen-... in Kleinbuchstaben wählen")
    ordner = "spiel/ton/stuecke/"+name+"/"
    return (ordner+"mix.ogg", ordner+"mix.bin", "spiel/licht/puls/"+name+".json",
            "spiel/musik/tuer/"+name+".pcm")


def grund(d):
    fordere(d["format"] == FORMAT and d["eigenmaterial"] is True, "Eigenmaterial bestätigen")
    dateien(d["id"])
    fordere(d["raum"] in RAEUME and d["quelle"] in ("stereo", "stems"), "Raum oder Quelle")
    for k in ("titel", "kuenstler"):
        t = d[k]
        fordere(isinstance(t, str) and 1 <= len(t.encode("utf-16-le")) <= 200 and t.strip() == t and
                all(unicodedata.category(c)[0] != "C" and c not in "<>/\\" for c in t), k)
    for k in ("bpm", "erster"):
        fordere(type(d[k]) in (int, float) and math.isfinite(d[k]), k)
    fordere(120 <= d["bpm"] <= 170 and 0 <= d["erster"] < 900, "BPM 120 bis 170, erste Eins ab 0 s")
    fordere(all(type(d[k]) is int and d[k] >= 0 for k in ("groove", "hoehepunkt")), "Taktnummern")


def raster(d, n):
    grund(d)
    fordere(type(n) is int and 0 < n <= MAX, "Dauer maximal 900 s")
    takte = math.floor(((n+.5)/SR-d["erster"])*d["bpm"]/240)
    if math.floor((d["erster"]+240*takte/d["bpm"])*SR+.5) > n:
        takte -= 1
    fordere(takte >= 32 and d["groove"]+16 <= takte and 8 <= d["hoehepunkt"] <= takte-8,
            "Mindestens 32 volle Takte, Groove plus 16, Höhepunkt mit 8 Takten davor und danach")
    return takte


def ogg_seiten(blob, n):
    pos = nr = 0
    serial = pre = None
    eos = False
    while pos < len(blob):
        fordere(not eos and pos+27 <= len(blob) and blob[pos:pos+5] == b"OggS\x00", "Ogg-Seiten")
        flags = blob[pos+5]
        granule, stream, seq = struct.unpack_from("<QII", blob, pos+6)
        start = pos+27+blob[pos+26]
        end = start+sum(blob[pos+27:start])
        fordere(start < end <= len(blob) and seq == nr and flags & ~7 == 0, "Ogg-Nutzdaten")
        if nr == 0:
            fordere(flags == 2 and start == 28 and end-start == 19 and
                    blob[start:start+10] == b"OpusHead\x01\x02" and blob[start+18] == 0, "OpusHead Stereo")
            pre, rate, gain = struct.unpack_from("<HIh", blob, start+10)
            fordere(rate == SR and gain == 0 and 0 < pre < 5760, "Opus-Kopf")
            serial = stream
        else:
            fordere(stream == serial and not flags & 2, "Verkettete Ogg-Datei")
        if nr == 1:
            fordere(blob[start:start+8] == b"OpusTags", "OpusTags")
        if flags & 4:
            fordere(granule == n+pre, "Ogg-Ende und MIX1 haben verschiedene Längen")
            eos = True
        pos, nr = end, nr+1
    fordere(eos and nr >= 3, "Ogg-Endseite fehlt")


def maskenformat(raw, n, gain):
    count = (n+H-1)//H + 1
    fordere(0 < gain <= 1.6 and len(raw) == HEADER.size+10*count and
            HEADER.unpack_from(raw) == (b"MIX1", n, gain, count), "MIX1-Kopf")
    m = np.frombuffer(raw, "u1", offset=16)
    fordere(np.all((m >> 4)+(m & 15) <= 15), "MIX1-Bandsumme")
    return m.reshape(count, 10)


def temp(stack):
    return stack.enter_context(tempfile.TemporaryFile())


def karte(stack, f, shape, modus="r"):
    y = np.memmap(f, mode=modus, dtype="<f4", shape=shape)
    stack.callback(y._mmap.close)
    return y


def ffmpeg(src, ziel, args):
    # Kein Dateiname, URL, Filterausdruck oder Shellargument aus Metadaten.
    cmd = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-xerror",
           "-threads", "1", "-filter_threads", "1", "-protocol_whitelist", "pipe", *args]
    p = subprocess.run(cmd, stdin=src, stdout=ziel, stderr=subprocess.PIPE, timeout=600)
    fordere(p.returncode == 0, "FFmpeg konnte die lokale Datei nicht umwandeln. Codec und Inhalt prüfen")


def lesen(stack, src, fmt, ch=2):
    f = temp(stack)
    ffmpeg(src, f, ["-err_detect", "crccheck+explode", "-f", fmt, "-i", "pipe:0",
                    "-map", "0:a:0", "-vn", "-sn", "-dn", "-t", "901", "-ac", str(ch),
                    "-ar", str(SR), "-f", "f32le", "pipe:1"])
    anzahl, rest = divmod(f.tell(), 4*ch)
    fordere(not rest and 0 < anzahl <= MAX, "Leere oder zu lange Aufnahme")
    return karte(stack, f, (anzahl, ch))


def stammkopf(kopf, ch):
    fordere(kopf.getframerate() == SR and kopf.getnchannels() == ch and
            kopf.getsampwidth() in (2, 3, 4) and kopf.getcomptype() == "NONE" and
            0 < kopf.getnframes() <= MAX, "Stems als PCM-WAV 48 kHz, Bass mono, Schlagzeug und Rest stereo")
    return kopf.getnframes()


def quelle(stack, path, ch=None):
    p = Path(path)
    fmt = FORMATE.get(p.suffix.lower())
    fordere(fmt and not str(path).startswith(("//", "\\\\")) and "://" not in str(path)
            and not p.is_symlink() and p.is_file(), "Lokale WAV-, FLAC-, MP3-, Ogg- oder Opus-Datei angeben")
    # FFmpeg erbt die physische Dateiposition. Bei gepuffertem Lesen kann seek(0)
    # nach der WAV-Prüfung nur den Python-Lesepuffer zurücksetzen.
    with p.open("rb", buffering=0) as src:
        if ch is None:
            return lesen(stack, src, fmt)
        fordere(fmt == "wav", "Einzelspuren als zeitgleich exportierte PCM-WAVs angeben")
        try:
            with wave.open(src, "rb") as kopf:
                n = stammkopf(kopf, ch)
        except (wave.Error, EOFError) as err:
            raise ValueError("Keine lesbare PCM-WAV-Spur") from err
        src.seek(0)
        spur = lesen(stack, src, fmt, ch)
        fordere(len(spur) == n, "Stems müssen beim Lesen die Samplezahl behalten")
        return spur


def bloecke(n, schritt=262144):
    for i in range(0, n, schritt):
        yield slice(i, min(i+schritt, n))


def pegel(x):
    power, peak = 0., 0.
    for s in bloecke(len(x)):
        y = x[s].astype("d")
        fordere(np.isfinite(y).all(), "Nicht endliche Samples")
        power += float(np.sum(y*y))
        peak = max(peak, float(np.max(np.abs(y))))
    fordere(power/x.size > 1e-10, "Stumme Quelle")
    return power/x.size, peak


def kodieren(stack, mix):
    energie, peak = pegel(mix)
    skala = min(1., .78/peak)
    for _ in range(3):
        roh, ogg = temp(stack), temp(stack)
        for s in bloecke(len(mix)):
            roh.write((mix[s]*skala).astype("<f4").tobytes())
        roh.seek(0)
        ffmpeg(roh, ogg, ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "pipe:0",
                          "-map_metadata", "-1", "-map_chapters", "-1", "-threads", "1",
                          "-c:a", "libopus", "-application", "audio", "-frame_duration", "20",
                          "-compression_level", "10", "-b:a", "96k", "-vbr", "constrained",
                          "-fflags", "+bitexact", "-f", "ogg", "pipe:1"])
        ogg.seek(0)
        blob = ogg.read()
        ogg_seiten(blob, len(mix))
        ogg.seek(0)
        dec = lesen(stack, ogg, "ogg")
        fordere(len(dec) == len(mix), "Opus-Rundlauf hat die Samplezahl verändert")
        e2, peak2 = pegel(dec)
        gain = float(np.float32(skala*math.sqrt(energie/e2)))
        fordere(0 < gain <= 1.6, "MIX1-Lautstärkefaktor")
        if peak2*max(1., gain) < .99:
            return blob, dec, gain, skala
        skala *= .88/(peak2*max(1., gain))
    raise ValueError("Übersteuerung im Opus-Rundlauf")

def quantisieren(weights):
    exakt = weights / weights.sum(axis=-1, keepdims=True)*15
    q = np.floor(exakt).astype("i4")
    rang = (exakt-q).argsort(axis=-1, kind="stable").argsort(axis=-1)
    q += rang >= (3-(15-q.sum(axis=-1, keepdims=True)))
    fordere((q >= 0).all() and (q.sum(axis=-1) == 15).all(), "Maskenrundung")
    return ((q[..., 0] << 4) + q[..., 1]).astype("u1")


def spektren(x, a, b, win):
    i, j = a*H-N//2, (b-1)*H+N//2
    z = np.zeros((j-i, 2), dtype="f")
    l, r = max(i, 0), min(j, len(x))
    z[l-i:r-i] = x[l:r]
    frames = np.lib.stride_tricks.sliding_window_view(z, N, axis=0)[::H]
    return np.fft.rfft(frames*win, axis=-1)


def masken(mix, stems, win, bins):
    count = (len(mix)+H-1)//H + 1
    out = np.empty((count, 10), dtype="u1")
    power = np.empty((count, 10))
    for block in bloecke(count, 64):
        if stems:
            x = np.stack([spektren(s, block.start, block.stop, win) for s in stems])
            gesamt = x.sum(axis=0)
            anteil = (x*gesamt.conj()).real + .08*np.abs(x)**2
            w = np.add.reduceat(anteil.sum(axis=2), bins, axis=-1).transpose(1, 2, 0)
            out[block] = quantisieren(np.maximum(w, 0)+1e-15)
        else:
            x = spektren(mix, block.start, block.stop, win)
            power[block] = np.add.reduceat(np.sum(abs(x)**2, axis=1), bins, axis=-1)
    if not stems:
        # Stereo-Näherung. Dauerhafte tiefe Energie zum Bass, kurze Anstiege eher zu den Drums.
        grund = np.median(np.lib.stride_tricks.sliding_window_view(
            np.pad(power, ((4, 4), (0, 0)), mode="edge"), 9, axis=0), axis=-1)
        impuls = np.clip((power-grund)/(power+grund+1e-12), 0, 1)
        tief = np.array([.88, .85, .75, .55, .28, .09, 0, 0, 0, 0])
        drum = .09 + .68*impuls
        bass = (1-drum)*tief
        out[:] = quantisieren(np.stack([drum, bass, 1-drum-bass], axis=-1))
    return out


def dekodiert(x, gain, m, win, band):
    # Derselbe zentrierte, periodische Hann und dieselben Hop- und Randpositionen wie im Deck.
    for block in bloecke(len(x), 64*H):
        lo, hi = block.start, block.stop
        a = max(0, (lo-N//2)//H+1)
        b = min(len(m), (hi+N//2+H-1)//H)
        fft = spektren(x, a, b, win)
        w = m[a:b, band]
        d = np.fft.irfft(fft*(w[:, None, :] >> 4), n=N, axis=-1)*win
        bass = np.fft.irfft(fft.mean(axis=1)*(w & 15), n=N, axis=-1)*win
        out = np.zeros((hi-lo, 3))
        norm = np.zeros(hi-lo)
        for k in range(a, b):
            start = k*H-N//2-lo
            links, rechts = max(0, start), min(hi-lo, start+N)
            wahl = slice(links-start, rechts-start)
            out[links:rechts, :2] += d[k-a, :, wahl].T
            out[links:rechts, 2] += bass[k-a, wahl]
            norm[links:rechts] += win[wahl]**2
        fordere(np.all(norm > 0), "Lücke im Dekodierraster")
        out = (out*(gain/15/norm[:, None])).astype("f")
        rest = (x[block].astype("d")*gain-out[:, :2]-out[:, 2:3]).astype("f")
        yield block, (out[:, :2], out[:, 2:3], rest)


def db(e):
    return round(10*math.log10(max(1e-16, float(e))), 3)


def analyse(x, gain, m, d, win, band):
    n = len(x)
    raster = np.rint((d["erster"]+np.arange(d["takte"]+1)*240/d["bpm"])*SR).astype("i8")
    summen = np.zeros((d["takte"], 3))
    start = int(raster[d["groove"]])
    stop = int(raster[d["groove"]+8])
    tuer = np.zeros(stop-start)
    # Energien in 10-ms-Schritten, 20-ms-Fenster. Ausschließlich aus den späteren Deckanteilen.
    segmente = np.zeros(((n+479)//480, 6))
    hz = np.fft.rfftfreq(960, 1/SR)
    fenster = np.hanning(961)[:-1]
    alt = [np.zeros(480) for _ in STEMS]
    freq = (((0, 35, 130), (1, 150, 600), (2, 900, 4500), (3, 7000, 20000)),
            ((4, 35, 400),), ((5, 300, 5000),))
    for sl, teile in dekodiert(x, gain, m, win, band):
        a, b = max(start, sl.start), min(stop, sl.stop)
        if b > a:
            rng = slice(a-sl.start, b-sl.start)
            tuer[a-start:b-start] = teile[0][rng].mean(axis=1)+teile[1][rng, 0]
        for j, y in enumerate(teile):
            e = np.mean(y.astype("d")**2, axis=1)
            for k in np.flatnonzero((raster[1:] > sl.start) & (raster[:-1] < sl.stop)):
                summen[k, j] += e[max(0, raster[k]-sl.start):raster[k+1]-sl.start].sum()
            # Die Restspur ist nur ein Energieindikator, kein Nachweis einer Stimme.
            z = np.concatenate([alt[j], y.mean(axis=1)])
            anfang = (sl.start-len(alt[j])+480)//480
            if sl.stop == n:
                z = np.pad(z, (0, (-len(z)) % 480))
            frames = np.lib.stride_tricks.sliding_window_view(z, 960)[::480]
            alt[j] = z[len(frames)*480:].copy()
            energie = abs(np.fft.rfft(frames*fenster, axis=-1))**2
            for index, l, r in freq[j]:
                segmente[anfang:anfang+len(frames), index] = np.sqrt(
                    energie[:, (hz >= l) & (hz < r)].sum(axis=1))
    rms = summen/np.diff(raster)[:, None]
    fordere(np.isfinite(rms).all() and np.all(rms.max(axis=0)>1e-10), "Mindestens ein stummer Deckanteil")
    plan = {k: [db(e) for e in rms[:, j]] for j, k in enumerate(STEMS)}
    return plan, puls(segmente, d), tuer


def puls(e, d):
    zeiten = (d["erster"]+np.arange(d["takte"]*16)*15/d["bpm"])*100
    vor = np.maximum(0, np.rint(zeiten-4).astype(int))
    nach = np.minimum(len(e), np.rint(zeiten+6).astype(int))
    werte = []
    for z, a, b in zip(np.rint(zeiten).astype(int), vor, nach):
        links = e[a:z].min(axis=0) if z>a else 0
        anstieg = np.maximum(0, e[z:b].max(axis=0)-links)
        werte.append([*anstieg[:4], *e[z:z+max(1, round(1500/d["bpm"])), 4:].mean(axis=0)])
    def norm(v):
        aktiv = v[v > .02*v.max()]
        return np.clip(v/max(1e-9, np.percentile(aktiv, 95) if aktiv.size else 0.), 0, 1)
    tiefe, mitte, clap, hoch, bass, rest = map(norm, np.array(werte).T)
    kick = np.sqrt(tiefe*mitte)
    kick[kick < .25] = 0
    werte = [kick, clap*(1-.7*kick*((np.arange(len(kick))//4)%2 == 0)), hoch*(1-.6*kick), bass, rest]
    out = dict(id=d["id"], takte=d["takte"], hatStimme=False)
    for k, v in zip(PULSE, werte):
        nums = np.rint(v*15).astype(int)
        if k in ("kick", "klatsche", "hihat"):
            abstand = int(.38*d["bpm"]/15)
            belegt = np.zeros(len(nums), dtype=bool)
            prior = v+(.35 if k=="kick" else .2 if k=="klatsche" else 0)*(np.arange(len(nums))%4 == 0)
            for i in np.argsort(-prior, kind="stable"):
                if nums[i] < 3:
                    continue
                if belegt[i]:
                    nums[i] = 2
                else:
                    belegt[max(i-abstand, 0):i+abstand+1] = True
        out[k] = "".join(format(int(x), "x") for x in nums)
    return out


def kicks(p):
    muster, takte = [], []
    for i in range(p["takte"]):
        z = "".join(str(round(int(x,16)*9/15)) for x in p["kick"][i*16:i*16+16])
        if z not in muster:
            muster.append(z)
        takte.append(muster.index(z))
    return dict(muster=muster, takte=takte, rein=[], heb=0)


def tuerdatei(y, d):
    bpm = float(np.float32(d["bpm"]))
    n = math.ceil(1920/bpm*6000)+4
    # Tiefpass und 8 ms weiche Flanken an der tatsächlichen Schleifengrenze.
    k = np.arange(-128, 129)
    h = np.sinc(2*260*k/SR)*np.hanning(len(k))
    z = np.convolve(np.pad(y, 128, mode="wrap"), h/h.sum(), "valid")
    flanke = .5-.5*np.cos(np.linspace(0, math.pi, 384))
    z[:384] *= flanke
    z[-384:] *= flanke[::-1]
    x = z[(np.arange(n)*8) % len(z)]
    faktor = float(np.float32(np.max(np.abs(x))))
    fordere(0 < faktor < 8 and n <= 200000, "Türbass leer oder außerhalb des Bereichs")
    info = struct.pack(">I", DOOR)+struct.pack("<I8f", n, 1, 6000, 8, bpm, d["groove"], d["erster"], faktor, 0)
    zahlen = np.rint(x/faktor*32767).astype("<i2")
    return info+zahlen[:128].tobytes()+zahlen[-128:].tobytes()+zahlen[::2].tobytes()

def untersuchen(blob, d):
    fordere(len(blob) >= 552 and struct.unpack_from(">I", blob)[0] == DOOR, "Türbasskennung")
    n, v, rate, bars, bpm, groove, erster, f, leer = struct.unpack_from("<I8f", blob, 4)
    fordere((v, rate, bars, bpm, groove, erster, leer) ==
            (1, 6000, 8, float(np.float32(d["bpm"])), d["groove"], float(np.float32(d["erster"])), 0)
            and 0 < f < 8 and n == math.ceil(1920/bpm*6000)+4 and n <= 200000
            and len(blob) == 552+2*((n+1)//2), "Kompakter Türbass")
    x = np.frombuffer(blob, "<i2", offset=552)
    links = np.frombuffer(blob, "<i2", count=128, offset=40)
    rechts = np.frombuffer(blob, "<i2", count=128, offset=296)
    fordere(np.array_equal(links[::2], x[:64]) and
            np.array_equal(rechts[n%2::2], x[-64:]), "Türbass-Ränder")


def ergebnis(ordner):
    fordere(not str(ordner).startswith(("//", "\\\\")) and not ordner.is_symlink(), "Lokaler Plattenordner")
    pfad = ordner/"platte.json"
    fordere(not pfad.is_symlink() and pfad.stat().st_size <= 1_000_000, "Metadaten")
    d = json.loads(pfad.read_bytes(), object_pairs_hook=eindeutig)
    fordere(d["maskenverfahren"] == ("naeherung" if d["quelle"] == "stereo" else "anteile")
            and type(d["eingangspegel"]) in (float, int) and 0 < d["eingangspegel"] <= 1, "Masken oder Skala")
    n, gain = d["mix1"]
    fordere(type(gain) in (float, int) and 0 < gain <= 1.6, "MIX1-Faktor")
    fordere(d["takte"] == raster(d, n), "Falsche Taktzahl")
    rels = dateien(d["id"])
    fordere(set(d["dateien"]) == set(rels), "Dateiliste")
    inhalt = []
    for rel, limit in zip(rels, (8_388_608, 300_000, 200_000, 200_552)):
        p = ordner/rel
        fordere(p.resolve() == ordner.resolve()/rel and p.is_file() and p.stat().st_size <= limit,
                "Fremder Pfad oder Größenlimit")
        blob = p.read_bytes()
        fordere(d["dateien"][rel] == [len(blob), sha(blob)], "Dateien nach Erstellung geändert")
        inhalt.append(blob)
    ogg, raw, pulsdatei, tuer = inhalt
    ogg_seiten(ogg, n)
    maskenformat(raw, n, gain)
    untersuchen(tuer, d)
    p = json.loads(pulsdatei, object_pairs_hook=eindeutig)
    fordere(p["id"] == d["id"] and p["takte"] == d["takte"] and p["hatStimme"] is False, "Puls-ID")
    for k in PULSE:
        fordere(len(p[k]) == d["takte"]*16 and re.fullmatch("[a-f0-9]+", p[k]), "Puls "+k)
    fordere(d["kicks"] == kicks(p), "Kickkarte passt nicht zum Puls")
    fordere(d["spuren"] == list(STEMS) and set(d["pegelJeTakt"]) == set(STEMS), "Spuren")
    for k in STEMS:
        werte = d["pegelJeTakt"][k]
        fordere(len(werte) == d["takte"] and all(type(v) in (float, int) and -160 <= v <= 24 for v in werte),
                "Taktpegel "+k)
    with ExitStack() as stack:
        datei = temp(stack)
        datei.write(ogg)
        datei.seek(0)
        x = lesen(stack, datei, "ogg")
        fordere(len(x)==n and pegel(x)[1]*max(gain, 1.)<.99, "Opus-Dekodierung oder Spitze")
    return {"takte": d["takte"]}


def bauen(args):
    ordner = args.ausgabe
    fordere(not str(ordner).startswith(("//", "\\\\")), "Lokaler Ausgabepfad")
    fordere(not ordner.exists() and not ordner.is_symlink(), "Frisches Ausgabeverzeichnis angeben")
    stems = (args.schlagzeug, args.bass, args.rest)
    fordere(bool(args.stereo) and not any(stems) or not args.stereo and all(stems),
            "Entweder Stereo oder alle drei separaten Spuren angeben")
    d = {k:getattr(args,k) for k in ("id","titel","kuenstler","raum","bpm","erster","groove",
                                      "hoehepunkt","eigenmaterial")}
    d.update(format=FORMAT, quelle="stereo" if args.stereo else "stems", spuren=list(STEMS))
    grund(d)
    with ExitStack() as stack:
        if args.stereo:
            teile = []
            mix = quelle(stack, args.stereo)
        else:
            fordere(all(not str(s).startswith(("//", "\\\\")) and "://" not in str(s)
                        and not Path(s).is_symlink() and Path(s).is_file() for s in stems), "Lokale Stems angeben")
            fordere(len({(os.stat(s).st_dev, os.stat(s).st_ino) for s in stems}) == 3, "Drei verschiedene Stems angeben")
            teile = [quelle(stack, s, ch) for s, ch in zip(stems, (2,1,2))]
            fordere(len(set(map(len, teile))) == 1, "Stems müssen samplegleich lang sein")
            for x in teile:
                pegel(x)
            mix = karte(stack, temp(stack), teile[0].shape, "w+")
            for sl in bloecke(len(mix)):
                mix[sl] = teile[0][sl]+teile[1][sl]+teile[2][sl]
        n = len(mix)
        d["takte"] = raster(d, n)
        win = np.hanning(N+1)[:-1]
        hz = np.fft.rfftfreq(N, 1/SR)
        kanten = [0,50,80,120,180,270,500,1000,2500,6000]
        bins = np.searchsorted(hz, kanten)
        band = np.searchsorted(kanten[1:], hz, side="right")
        m = masken(mix, teile, win, bins)
        ogg, dekodiert_mix, gain, skala = kodieren(stack, mix)
        d.update(mix1=[n, gain], eingangspegel=skala, maskenverfahren="anteile" if teile else "naeherung")
        raw = HEADER.pack(b"MIX1", n, gain, len(m))+m.tobytes()
        maskenformat(raw, n, gain)
        plan, p, y = analyse(dekodiert_mix, gain, m, d, win, band)
        d.update(pegelJeTakt=plan, kicks=kicks(p))
        teile = (ogg, raw, jsonbytes(p), tuerdatei(y, d))
    fordere(len(ogg) <= 8_388_608, "Der umgewandelte Mix überschreitet 8 MiB. Bitte eine kürzere Aufnahme wählen.")
    d["dateien"] = {rel:[len(b), sha(b)] for rel,b in zip(dateien(d["id"]), teile)}
    ordner.mkdir(mode=0o700)
    for rel, blob in zip(dateien(d["id"]), teile):
        aus = ordner/rel
        aus.parent.mkdir(parents=True, exist_ok=True)
        with aus.open("xb") as f:
            f.write(blob)
    with (ordner/"platte.json").open("xb") as f:
        f.write(jsonbytes(d))
    return ergebnis(ordner)


def dezimal(v):
    if type(v) in (float, int):
        return float(v)
    fordere(isinstance(v, str) and re.fullmatch(r"[0-9]{1,4}(?:[.,][0-9]{1,10})?", v),
            "Zeit oder Tempo als Dezimalzahl angeben")
    return float(v.replace(",", "."))


def sekunden(v):
    if isinstance(v, str) and ":" in v:
        fordere(re.fullmatch(r"[0-9]{1,2}:[0-5][0-9](?:[.,][0-9]{1,10})?", v),
                "Erste Eins in Sekunden oder Minuten:Sekunden eingeben")
        minuten, rest = v.split(":")
        return int(minuten)*60+dezimal(rest)
    return dezimal(v)


def eindeutig(paare):
    d = dict(paare)
    fordere(len(paare) == len(d), "Doppelter Schlüssel")
    return d


# Bedienung und Übergabe an den lokalen Katalogimport.
import shutil
from urllib.parse import urlsplit

ORTE = ("Barn", "Elise Indoor", "Elise Yard", "Waterbridge", "Globe", "Trezor",
        "Rombus", "House Garden", "K-Street", "KissKat", "Berghall", "Sunrise")
PROJEKT = Path(__file__).resolve().parents[1]


def beschriftung(x, n, kurz=False):
    x = unicodedata.normalize("NFC", x.strip())
    fordere(not re.search(r"(?i:file:|(?:^|\s)[a-z]:[\\/]|\\\\|(?:^|\s)/(?:[^\s/]+/)+)", x),
            "Keine lokalen Dateipfade in die öffentlichen Angaben schreiben.")
    fordere(1 <= len(x) <= n and not x.startswith("-") and
            not any(c in "<>" or unicodedata.category(c).startswith("C") for c in x),
            f"Bitte eine Zeile mit höchstens {n} Zeichen angeben. Ohne spitze Klammern oder führendes Minus.")
    if kurz:
        fordere("/" not in x and "\\" not in x and len(x.encode("utf-16-le")) <= 200,
                "Bitte einen kürzeren Namen ohne Schrägstriche angeben.")
    return x


def webseite(x):
    if not x.strip():
        return None
    x = beschriftung(x, 500)
    u = urlsplit(x)
    text = "Eine öffentliche HTTPS-Adresse ohne Anmeldung, Leerzeichen oder Suchparameter angeben."
    h = (u.hostname or "").rstrip(".")
    fordere(x.startswith("https://") and "." in h and u.username is None and not u.query and
            "?" not in x and "\\" not in x and not any(c.isspace() for c in x) and
            not h.endswith((".local", ".internal", ".localhost", ".lan")) and u.port in (None, 443), text)
    fordere(h.rsplit(".", 1)[-1].isalpha() and all(re.fullmatch(r"[a-z0-9-]+", lab)
            for lab in h.encode("idna").decode().split(".")), text)
    return x


def raumliste(angaben):
    namen = {}
    for i, (kennung, ort) in enumerate(zip(RAEUME, ORTE), 1):
        for alias in (str(i), kennung, ort):
            namen[alias.lower()] = kennung
    liste = []
    for zeile in angaben:
        for stueck in zeile.split(","):
            ort = namen.get(stueck.lower().strip())
            fordere(ort, "Bitte die Nummer oder den Namen aus der Raumliste wählen.")
            fordere(ort not in liste, "Jeden Raum nur einmal wählen.")
            liste.append(ort)
    fordere(liste, "Mindestens einen Raum auswählen.")
    return liste


def zeit(t):
    m, s = divmod(round(t * 1000), 60000)
    return f"{m:02d}:{s/1000:06.3f}"


def tempowert(bpm, erster, takt17):
    fordere(not (bpm and takt17), "Entweder BPM oder den Beginn von Takt 17 angeben.")
    if bpm:
        z = dezimal(bpm)
    else:
        ende = sekunden(takt17)
        fordere(ende > erster, "Takt 17 muss nach der ersten Eins beginnen.")
        z = 3840 / (ende - erster)
    fordere(120 <= z <= 170, "Für dieses Deck sind 120 bis 170 BPM möglich.")
    return z


def marke(x, erster, bpm, ab):
    if ":" in x:
        pos = (sekunden(x) - erster) * bpm / 240
        fordere(pos >= 0, "Die Marke liegt vor der ersten Eins.")
        nr = math.floor(pos + .5)
    else:
        fordere(re.fullmatch("[0-9]{1,3}", x), "Zeit als Minuten:Sekunden oder einen Takt ab 0 angeben.")
        nr = int(x)
    fordere(ab <= nr <= 637, f"Früheste Marke ist {zeit(erster + ab*240/bpm)}.")
    return nr


def neuer_ordner(x):
    fordere(re.fullmatch("[a-zA-Z0-9_-]{1,70}", x) and not x.startswith("-") and
            not re.fullmatch(r"(?i:src|web|media|platten|werkzeuge|node_modules|con|prn|aux|nul|com[0-9]|lpt[0-9])", x),
            "Einen einzelnen Ordnernamen mit Buchstaben a bis z, Ziffern, Minus oder Unterstrich wählen.")
    fordere(not any(p.name.casefold() == x.casefold() for p in PROJEKT.iterdir()),
            "Der Ausgabeordner ist belegt. Bitte einen anderen Namen wählen.")
    return x


def dateiname(text):
    text = text.strip().removeprefix('"').removesuffix('"')
    p = Path(text)
    fordere(not text.startswith(("//", "\\\\")) and "://" not in text and
            p.suffix.lower() in FORMATE and p.is_file() and not p.is_symlink(),
            "Eine lokale, vorhandene WAV-, FLAC-, MP3-, Ogg- oder Opus-Datei angeben.")
    pfad = p.resolve()
    fordere(not pfad.is_relative_to(PROJEKT/"media") and not pfad.is_relative_to(PROJEKT/"web"),
            "Die Originalaufnahme außerhalb der Spielmedien und Webdateien aufbewahren.")
    return pfad


def kennung(args):
    if args.id is not None:
        dateien(args.id)
        return args.id
    # Derselbe Beitrag erhält bei gleichem Inhalt und gleicher Beschriftung
    # wieder dieselbe Kennung, auch nach Umbenennen der Eingabedatei.
    h = hashlib.sha256(jsonbytes([args.kuenstler, args.titel]))
    for p in ([args.stereo] if args.stereo else [getattr(args, name) for name in STEMS]):
        h.update(struct.pack(">Q", p.stat().st_size))
        with p.open("rb") as f:
            for b in iter(lambda: f.read(1024 * 1024), b""):
                h.update(b)
    return "eigen-" + h.hexdigest()[:32]


def aufruf(args, beitrag):
    befehl = ["node", str(PROJEKT/"werkzeuge"/"einlegen.mjs"), str(beitrag.resolve()),
              "--ausgabe", args.ziel, "--lizenz", args.lizenz]
    for r in args.raeume:
        befehl += ["--raum", r]
    for k in ("quelle", "hinweis"):
        if getattr(args, k):
            befehl += ["--"+k, getattr(args, k)]
    return befehl


def sammle(a):
    dialog = a.dialog or (sys.stdin.isatty() and not a.ohne_dialog)

    def frage(wert, feld, prompt, lies):
        if wert is not None:
            try:
                return lies(wert)
            except ValueError as e:
                raise ValueError(f"{feld}. {e}") from e
        fordere(dialog, f"{feld} fehlt. Bitte mit --dialog starten oder den Wert angeben.")
        while True:
            try:
                return lies(input(prompt+" ").strip())
            except ValueError as e:
                print(e)

    if dialog:
        print("\nEigene Platte aufnehmen\nMit Strg+C kannst du bis zur Bestätigung abbrechen.")
    spuren = [getattr(a, k) for k in STEMS]
    if any(spuren):
        fordere(all(spuren) and not a.datei and not a.stereo,
                "Für Einzelspuren Schlagzeug, Bass und Rest zusammen angeben, ohne Stereomix.")
        for k in STEMS:
            setattr(a, k, dateiname(getattr(a, k)))
    else:
        fordere(not (a.datei and a.stereo), "Die Stereodatei einmal angeben.")
        a.stereo = frage(a.datei or a.stereo, "Datei", "Pfad deiner Aufnahme?", dateiname)
    for k, label in (("titel","Titel"), ("kuenstler","Künstlername")):
        setattr(a, k, frage(getattr(a, k), label, label+" im Spiel?", lambda x: beschriftung(x, 96, True)))
    if dialog and a.raum is None:
        print("\nWelche Räume sollen die Platte anbieten?")
        print("Die Platte ergänzt die Auswahl auf den zwölf Floors. Radio und inaktiver Eintrag bleiben unverändert.")
        for i in range(0, len(ORTE), 3):
            print("  ".join(f"{j+1:2d} {ORTE[j]:16s}" for j in range(i, i+3)))
    a.raeume = frage(a.raum, "Raum", "Nummern mit Komma trennen, etwa 1, 6.",
                     lambda x: raumliste(x if isinstance(x, list) else [x]))
    a.raum = a.raeume[0]
    if dialog:
        print("\nBeim ersten vollen Takt beginnt die Zählung. Lies Zeitmarken im Player ab.")
    a.erster = frage(a.erster, "Erste Eins", "Wann beginnt die erste Eins? Für 00:00 einfach Eingabe drücken.",
                     lambda x: sekunden(x or "0"))
    if a.takt17 is not None:
        a.bpm = tempowert(a.bpm, a.erster, a.takt17)
    else:
        a.bpm = frage(a.bpm, "Tempo", "BPM? Falls unbekannt, Eingabe drücken und 16 Takte zählen.",
                      lambda x: tempowert(x, a.erster, None) if x else None)
        if a.bpm is None:
            a.bpm = frage(None, "Takt 17", "Zeit am Anfang des 17. Takts? Beispiel 00:30,000",
                          lambda x: tempowert(None, a.erster, x))
    a.groove = frage(a.groove, "Groove", "Wann trägt der Beat mindestens 16 Takte? Zeit als mm:ss,sss.",
                     lambda x: marke(x, a.erster, a.bpm, 0))
    a.hoehepunkt = frage(a.hoehepunkt, "Höhepunkt",
                         "Wo setzt der Höhepunkt ein? Zeit als mm:ss,sss, mit je 8 Takten davor und danach.",
                         lambda x: marke(x, a.erster, a.bpm, 8))
    a.lizenz = frage(a.lizenz, "Nutzungsangabe", "Welche Lizenz oder Nutzungserlaubnis gilt für diese Aufnahme?",
                     lambda x: beschriftung(x, 180))
    a.quelle = frage(a.quelle if dialog else a.quelle or "", "Quelle", "Öffentliche HTTPS-Quelle, falls vorhanden?",
                     webseite)
    a.hinweis = frage(a.hinweis if dialog else a.hinweis or "", "Hinweis", "Weitere Nennung, falls nötig?",
                      lambda x: beschriftung(x, 600) if x else None)
    a.ziel = frage(a.ausgabe, "Ausgabe", "Neuer Ordner im Projekt? Beispiel meine-musik",
                   neuer_ordner)
    print(f"\n{a.titel} von {a.kuenstler} in " + ", ".join(ORTE[RAEUME.index(r)] for r in a.raeume))
    print(f"{a.bpm:.4f} BPM, erste Eins {zeit(a.erster)}")
    for n, t in (("Groove", a.groove), ("Höhepunkt", a.hoehepunkt)):
        print(f"{n} ab {zeit(a.erster+t*240/a.bpm)} (Takt {t} ab 0)")
    print("Benötigte Spieldauer mindestens", zeit(a.erster + max(32, a.groove+16, a.hoehepunkt+8)*240/a.bpm))
    print(f"Nutzungsangabe im Spiel   {a.lizenz}")
    if a.quelle:
        print("Quelle im Spiel  ", a.quelle)
    if a.hinweis:
        print("Weitere Nennung  ", a.hinweis)
    print("Neue Website im Projektordner", a.ziel)
    if not a.eigenmaterial and dialog:
        a.eigenmaterial = input("Darfst du diese Aufnahme für das Spiel verarbeiten und möchtest du starten? [ja/nein] ").strip().lower() == "ja"
    fordere(a.eigenmaterial, "Keine Bestätigung. Es wurde keine Aufnahme umgewandelt.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("datei", nargs="?", help="Stereomix auf diesem Rechner")
    parser.add_argument("--stereo", help="Alternative zur direkten Dateiangabe")
    for k in STEMS:
        parser.add_argument("--"+k, help="Gleich lange Einzelspur, PCM-WAV mit 48 kHz")
    schalter = parser.add_mutually_exclusive_group()
    schalter.add_argument("--dialog", action="store_true", help="Fehlende Angaben abfragen")
    schalter.add_argument("--ohne-dialog", action="store_true", help="Alle Angaben aus dem Aufruf verwenden")
    parser.add_argument("--titel")
    parser.add_argument("--kuenstler")
    parser.add_argument("--raum", action="append", help="Nummer oder Raumname, mehrfach möglich")
    parser.add_argument("--erster", help="Erste Eins in Sekunden oder mm:ss,sss")
    tempo = parser.add_mutually_exclusive_group()
    tempo.add_argument("--bpm", help="Konstantes Tempo von 120 bis 170 BPM")
    tempo.add_argument("--takt17", help="Statt BPM die Startzeit des 17. Takts")
    for k in ("groove", "hoehepunkt"):
        parser.add_argument("--"+k, help="Zeit mm:ss,sss oder ganze Taktnummer ab 0")
    parser.add_argument("--lizenz", help="Nutzungsangabe für die Aufnahme")
    parser.add_argument("--hinweis", help="Weitere Nennung")
    parser.add_argument("--quelle", help="Öffentliche HTTPS-Adresse")
    parser.add_argument("--eigenmaterial", action="store_true", help="Berechtigung zur Verarbeitung bestätigen")
    parser.add_argument("--id", help="Optional eigene Kennung mit eigen- am Anfang")
    parser.add_argument("--ausgabe", help="Freier Name für die neue Website im Projektordner")
    args = parser.parse_args()
    fordere(sys.version_info >= (3, 10), "Mindestens Python 3.10 installieren.")
    fordere(np is not None, "NumPy fehlt. Im Python-Umfeld mit python -m pip install numpy installieren.")
    fordere(shutil.which("ffmpeg"), "FFmpeg mit libopus installieren und in den Suchpfad aufnehmen.")
    fordere(shutil.which("node"), "Node.js installieren und in den Suchpfad aufnehmen.")
    fordere((PROJEKT/"werkzeuge"/"einlegen.mjs").is_file(), "Das Importwerkzeug einlegen.mjs fehlt.")
    sammle(args)
    args.id = kennung(args)
    sammlung = PROJEKT/"platten"
    fordere(not sammlung.is_symlink() and (not sammlung.exists() or
            not any(p.name.casefold() == args.id for p in sammlung.iterdir())),
            "Diese Kennung gibt es bereits im Plattenordner. Die bisherige Platte bleibt erhalten.")
    for rel in dateien(args.id):
        p = PROJEKT/"media"/rel.removeprefix("spiel/")
        fordere(not p.exists() and not p.is_symlink(), "Diese Kennung ist bereits im Projekt belegt.")
    print("Erzeuge Deckdateien, Lichtpuls und Türbass …", flush=True)
    with tempfile.TemporaryDirectory(prefix="platte-") as tmp:
        args.ausgabe = Path(tmp)/"beitrag"
        bericht = bauen(args)
        print(f"{bericht['takte']} volle Takte. Lege die Platte ein …", flush=True)
        status = subprocess.run(aufruf(args, args.ausgabe), cwd=PROJEKT)
        fordere(status.returncode == 0, "Der Import konnte die Website nicht fertigstellen. Bitte die Meldung darüber beachten.")
    print("Fertig. Öffne deine Website über den Webserver und höre die neue Platte im Spiel an.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        sys.exit("\nAbgebrochen.")
    except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError, struct.error,
            OverflowError, UnicodeError) as e:
        sys.exit("Import abgebrochen. "+(str(e) if isinstance(e, (ValueError, OSError)) else type(e).__name__))
