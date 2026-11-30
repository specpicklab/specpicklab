# og-image.png 재생성 가이드

`og-image.png`(1200×630)는 디자인 원본 파일이 따로 없고, **기존 PNG에서 바뀐 문구만 다시 그려** 만든다.
레이아웃·로고·우측 카드 목업·배경(연한 원)은 원본 픽셀을 그대로 두고, 텍스트 영역만 지워 새 문구를 그린다.

## 확정된 타이포그래피 (원본 PNG와 픽셀 대조로 확인)

| 요소 | 폰트 | 크기 | 자간 | 색 |
|---|---|---|---|---|
| 헤드라인 1줄 (`더 나은 선택,`) | Pretendard ExtraBold | 58px | -2px | `#142E28` |
| 헤드라인 2줄 (`더 나은 실속.`) | Pretendard ExtraBold | 58px | -2px | `#087F60` |
| 서브라인 | Pretendard Medium | 23px | 0 | `#4B5563` |
| 배경 | — | — | — | `#F7F8FA` |

- 헤드라인 잉크 시작점: x=63, 1줄 y=165 / 2줄 y=237 (2줄 기준선 간격 72px)
- 서브라인 잉크 시작점: y=321, 텍스트 `월급부터 생활비까지 · 내 조건으로 계산하는 생활 계산기 N종`

## 절차

```bash
# 1) Pretendard 정적 OTF 준비 (v1.3.9)
curl -sL -o pretendard.zip \
  https://github.com/orioncactus/pretendard/releases/download/v1.3.9/Pretendard-1.3.9.zip
python3 - <<'PY'
import zipfile, os
z = zipfile.ZipFile('pretendard.zip'); os.makedirs('fonts', exist_ok=True)
for n in z.namelist():
    if n.endswith('.otf') and 'alternative' not in n:
        open('fonts/' + os.path.basename(n), 'wb').write(z.read(n))
PY

# 2) 현재 og-image.png를 백업하고 새 문구로 재생성
cp og-image.png og-image.orig.png
python3 docs/og-image/gen-og-image.py og-image.orig.png og-image.png

# 3) 눈으로 확인 (읽기 도구로 PNG 열기) 후 배포
```

`gen-og-image.py`의 `FONTS` 상수를 위 `fonts/` 경로로 맞추고, 문구를 바꾸려면
`HEADLINE_2`·`SUBLINE` 값을 수정한다. 서브라인의 `N종`은 숫자 한 글자만 교체하는 방식이라
`SUBLINE_FROM`/`SUBLINE_TO`(예: `8종` → `9종`)로 지정한다.

## 배포 시 주의

- `og:image` URL의 `?v=` 값을 반드시 올린다(현재 `20261130b`). 카카오톡·페이스북은 URL 단위로
  캐시하므로 파라미터가 그대로면 옛 이미지가 계속 보인다. 33개 HTML 전부 같은 값을 쓴다.
- 배포 후 `https://thesilsok.com/og-image.png`가 로컬 파일과 바이트 동일한지 확인한다.
