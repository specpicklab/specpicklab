#!/usr/bin/env python3
"""og-image.png(1200×630)의 문구만 다시 그린다.

원본 PNG에서 헤드라인 2번째 줄과 서브라인의 계산기 개수만 교체하고,
로고·카드 목업·배경·1번째 줄은 원본 픽셀을 그대로 쓴다.

사용: python3 docs/og-image/gen-og-image.py <원본.png> <출력.png>
준비물: Pretendard 정적 OTF(Pretendard-ExtraBold.otf, Pretendard-Medium.otf) — GENERATE.md 참고
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np

SRC = sys.argv[1] if len(sys.argv) > 1 else 'og-image.png'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'og-image-new.png'

FONTS = os.environ.get('PRETENDARD_DIR', 'fonts')   # Pretendard OTF 폴더
BG = (247, 248, 250)                 # #F7F8FA
GREEN = (8, 127, 96)                 # #087F60
SUB = (75, 85, 99)                   # #4B5563

HEADLINE_2 = '더 나은 실속.'          # 2번째 줄 문구 (원본: '더 많이 남는 돈.')
SUB_FROM = '8'                       # 서브라인에 있던 계산기 개수
SUB_TO = '9'                         # 새 계산기 개수 (한 자리일 때)
DIGIT_BOX = (556, 318, 572, 345)     # 서브라인 개수 글자 영역(지울 범위, '종'의 첫 획 x=573은 건드리지 않는다)
# 원본에서 개수 글자의 잉크가 시작하는 지점 — 한 자리 숫자일 때 그대로 쓴다.
DIGIT_INK = (560, 323)
HEADLINE_INK = (63, 237)             # 2번째 줄 잉크 시작점


def ink_of(text, font, track, color):
    img = Image.new('RGB', (1400, 300), BG)
    d = ImageDraw.Draw(img)
    x = 200.0
    for ch in text:
        d.text((x, 200), ch, font=font, fill=color, anchor='ls')
        x += font.getlength(ch) + track
    arr = np.array(img).astype(int)
    m = np.abs(arr - np.array(BG)).sum(axis=2) > 20
    ys, xs = np.where(m)
    return img.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def paste_ink(base, crop, left, top):
    base.paste(crop, (left, top))


def main():
    im = Image.open(SRC).convert('RGB')
    d = ImageDraw.Draw(im)

    # 1) 헤드라인 2번째 줄 (해당 영역은 단색 배경)
    d.rectangle([55, 230, 700, 312], fill=BG)
    head = ImageFont.truetype(f'{FONTS}/Pretendard-ExtraBold.otf', 58)
    paste_ink(im, ink_of(HEADLINE_2, head, -2.0, GREEN), *HEADLINE_INK)

    # 2) 서브라인의 계산기 개수
    d.rectangle(list(DIGIT_BOX), fill=BG)
    sub = ImageFont.truetype(f'{FONTS}/Pretendard-Medium.otf', 23)
    paste_ink(im, ink_of(SUB_TO, sub, 0.0, SUB), *DIGIT_INK)

    im.save(OUT, optimize=True)
    print('saved', OUT, im.size)


if __name__ == '__main__':
    main()
