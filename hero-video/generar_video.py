"""Render local del hero de IVRA. Requiere Python, Pillow y FFmpeg con libx264.

Ejecutar con python generar_video.py desde cualquier carpeta. Los recorridos
se editan en TOMAS. Cada encuadre contiene (centro_x, centro_y, ancho),
expresados como fracciones de la imagen de origen. El alto se calcula a 16:9.
"""

from dataclasses import dataclass
import math
from pathlib import Path
import subprocess
import tempfile

from PIL import Image


CARPETA = Path(__file__).resolve().parent
SALIDA = CARPETA / "ivra-hero-cinematic.mp4"
ANCHO, ALTO = 1920, 1080
FPS = 30
BITRATE = "2150k"


@dataclass(frozen=True)
class Toma:
    archivo: str
    inicio: tuple[float, float, float]
    fin: tuple[float, float, float]
    segundos: float = 4.0
    # 0 = velocidad constante. Los valores entre 0 y 1 suavizan los extremos.
    suavidad: float = 0.18


TOMAS = (
    Toma("escena-01.png", (.496, .503, .975), (.552, .527, .862)),
    Toma("escena-02.png", (.455, .500, .886), (.546, .500, .886)),
    Toma("escena-03.png", (.477, .500, .915), (.528, .551, .874)),
    Toma("escena-04.png", (.497, .505, .975), (.493, .580, .814)),
)


def encuadre(imagen, toma, t):
    # Esta curva mantiene velocidad positiva incluso en el primer y último cuadro.
    avance = t - toma.suavidad * math.sin(2 * math.pi * t) / (2 * math.pi)
    x0, y0, a0 = toma.inicio
    x1, y1, a1 = toma.fin
    x = imagen.width * (x0 + (x1 - x0) * avance)
    y = imagen.height * (y0 + (y1 - y0) * avance)
    ancho = imagen.width * a0 * (a1 / a0) ** avance
    alto = ancho * ALTO / ANCHO
    caja = (x - ancho / 2, y - alto / 2, x + ancho / 2, y + alto / 2)
    if not (0 <= caja[0] < caja[2] <= imagen.width
            and 0 <= caja[1] < caja[3] <= imagen.height):
        raise ValueError(f"Encuadre fuera de la imagen en {toma.archivo}, t={t}")
    return caja


def generar():
    # Un intermedio local sin pérdidas permite dos pasadas sin repetir el remuestreo.
    with tempfile.TemporaryDirectory(dir=CARPETA) as carpeta_temporal:
        tmp = Path(carpeta_temporal)
        intermedio = tmp / "tomas.mkv"
        base = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y"]
        conversor = ["-vf", "scale=out_color_matrix=bt709:out_range=tv",
                     "-pix_fmt", "yuv420p", "-colorspace", "bt709",
                     "-color_primaries", "bt709", "-color_trc", "iec61966-2-1",
                     "-color_range", "tv"]
        comando = base + ["-f", "rawvideo", "-pixel_format", "rgb24",
                          "-video_size", f"{ANCHO}x{ALTO}", "-framerate", str(FPS),
                          "-i", "pipe:0", *conversor, "-c:v", "ffv1", str(intermedio)]
        with subprocess.Popen(comando, stdin=subprocess.PIPE) as proceso:
            try:
                for toma in TOMAS:
                    cuadros = round(toma.segundos * FPS)
                    if cuadros < 2 or not 0 <= toma.suavidad < 1:
                        raise ValueError(f"Duración o suavidad inválida en {toma.archivo}")
                    with Image.open(CARPETA / toma.archivo) as origen:
                        imagen = origen.convert("RGB")
                    for i in range(cuadros):
                        caja = encuadre(imagen, toma, i / (cuadros - 1))
                        cuadro = imagen.resize((ANCHO, ALTO), Image.Resampling.LANCZOS, box=caja)
                        proceso.stdin.write(cuadro.tobytes())
            finally:
                proceso.stdin.close()
            if proceso.wait():
                raise RuntimeError("FFmpeg falló durante el render de las tomas")

        codificar = base + ["-i", str(intermedio), "-an", "-c:v", "libx264",
                            "-preset", "slow", "-b:v", BITRATE, "-pix_fmt", "yuv420p",
                            "-passlogfile", str(tmp / "pasada")]
        subprocess.run(codificar + ["-pass", "1", "-f", "null", "-"], check=True)
        salida = tmp / SALIDA.name
        subprocess.run(codificar + ["-pass", "2", "-movflags", "+faststart", str(salida)],
                       check=True)
        salida.replace(SALIDA)


if __name__ == "__main__":
    generar()
