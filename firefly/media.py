import shutil


def ffmpeg_executable() -> str:
    """System ffmpeg or the platform-specific binary shipped in the Python wheel."""
    path = shutil.which("ffmpeg")
    if path:
        return path
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except (ImportError, RuntimeError):
        raise RuntimeError("Install ffmpeg on PATH or install imageio-ffmpeg") from None
