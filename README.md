# 인생 지식 도감

26개 분야 161편 지식 노트 · 용어 카드·퀴즈 60선 · 세계 위인 100인 · 미술·음악 명작 100선 · 사자성어·속담·명언 100선을 한 화면에서 보는 정적 웹앱(PWA)입니다.

- 주소: https://rudsud5123-crypto.github.io/life-knowledge/
- 구성: 순수 HTML/CSS/JS (빌드 없음). GitHub Pages `main` 브랜치 루트에서 그대로 서빙.
- 기록(읽음 `read_*` · 북마크 `bm_*` · 퀴즈 `quiz_*` · 메모 `memo_*` · 용어 `term_*` · 위인 `ppl_*` · 명작 `art_*` · 명언·속담 `idm_*`)은 브라우저 `localStorage`에만 저장됩니다. 서버·계정 없음.
- 아이콘은 외부 이미지 없이 `index.html` 안의 인라인 SVG 스프라이트(`#glyph-*`, `#catpic-*`)로 그립니다.
- `sw.js`는 온라인일 때 항상 네트워크에서 받고, 오프라인일 때만 캐시를 씁니다.
