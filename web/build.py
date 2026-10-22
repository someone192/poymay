"""Собирает игру в один HTML-файл.

    python3 web/build.py

Создаёт два файла:
  web/dist/index.html              — веб-версия («Шпион»), её можно выложить на любой сайт;
  app/src/main/assets/index.html   — версия для приложения («Поймай, если сможешь») со сканером QR-кода.

Исходники лежат в web/src, шрифт Geologica — в web/fonts.
"""
import base64
import os

WEB = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(WEB)
SRC = os.path.join(WEB, 'src')
FONTS = os.path.join(WEB, 'fonts')


def read(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as f:
        return f.read()


def strip_comments(js):
    return '\n'.join(line for line in js.split('\n') if not line.startswith('//')).strip()


def font(name):
    with open(os.path.join(FONTS, name), 'rb') as f:
        return base64.b64encode(f.read()).decode()


def build(title, scanner, dst):
    out = read('template.html')
    parts = {
        'FONT_CYR': font('geologica-cyrillic-shrp-normal.woff2'),
        'FONT_LAT': font('geologica-latin-shrp-normal.woff2'),
        'CSS': read('style.css').strip(),
        'QR': strip_comments(read('qrcode.min.js')),
        'SCANNER': ('<script>\n/* jsQR: Copyright 2017 Cosmo Wolfe. Apache License 2.0. */\n'
                    + strip_comments(read('jsqr.min.js')) + '\n</script>') if scanner else '',
        'TITLE': title,
        'DATA': read('data.js').strip(),
        'ENGINE': read('engine.js').strip(),
        'UI': read('ui.js').strip(),
    }
    for key, value in parts.items():
        marker = '{{' + key + '}}'
        assert marker in out, marker
        out = out.replace(marker, value)
    assert '{{' not in out.replace('${{', ''), 'в шаблоне осталась незаполненная вставка'
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, 'w', encoding='utf-8', newline='\n') as f:
        f.write(out)
    print(os.path.relpath(dst, ROOT), len(out.encode('utf-8')), 'байт')


build('Шпион', False, os.path.join(WEB, 'dist', 'index.html'))
build('Поймай, если сможешь', True, os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'index.html'))
