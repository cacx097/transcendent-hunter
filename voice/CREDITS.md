# 음성

- 도구: ElevenLabs, 모델 `eleven_v4`
- 만든 날: 2026-12-22
- 다듬기: `tools/build_voice.py` (-18 LUFS, -1.5 dBTP 아래, MP3 64kbps 한 채널). 관리자는 줄마다 높이와 방의 울림을 달리하고, 헌터는 Kang 을 올려 젊고 단단하게, 교신은 300~3400Hz 무전 띠

| 줄 | 성우 | 성우의 식별값 | 고른 번호 | 안정 / 닮음 / 표현 / 빠르기 | 반음 | 울림 | 대사 |
|---|---|---|---|---|---|---|---|
| `cut_rank_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 3 | 0.65 / 0.85 / 0.1 / 1.12 | 0 | 넓은 띠 | 각성 확인. 한계가, 다시 쓰입니다. |
| `cut_trans_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 5 | 0.65 / 0.85 / 0.1 / 1.12 | 0 | 넓은 띠 | 초월 인가. 탑이 당신을 기억합니다. |
| `cut_trans_jin` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 3 | 0.4 / 0.85 / 0.5 / 1.0 | +2 | 짧은 방 | 여기서부터가, 진짜다. |
| `cut_rank_jin` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 2 | 0.4 / 0.85 / 0.5 / 1.0 | +2 | 짧은 방 | 아직, 더 올라간다. |
| `boss_w1_in` | Kang | `8G6jifm9f1BhHXadvwOt` | 3 | 0.35 / 0.85 / 0.45 / 0.92 | -1 | gate | 문은 열리지 않는다. 돌아가라. |
| `boss_w2_in` | Kang | `8G6jifm9f1BhHXadvwOt` | 5 | 0.5 / 0.85 / 0.3 / 1.02 | +0 | water | 가라앉아라. 기도는 닿지 않는다. |
| `boss_w3_in` | Kang | `8G6jifm9f1BhHXadvwOt` | 3 | 0.35 / 0.85 / 0.45 / 0.92 | -2 | stone | 죄인이여, 목을 내놓아라. |
| `boss_w4_in` | Kang | `8G6jifm9f1BhHXadvwOt` | 4 | 0.75 / 0.85 / 0.05 / 0.96 | +1 | ice | 움직이지 마라. 얼어붙은 채로 보겠다. |
| `boss_w5_in` | Kang | `8G6jifm9f1BhHXadvwOt` | 3 | 0.65 / 0.85 / 0.15 / 1.04 | -3 | abyss | 네 이름은, 이미 지워진 장이다. |
| `boss_w6_in` | Kang | `8G6jifm9f1BhHXadvwOt` | 2 | 0.35 / 0.85 / 0.55 / 0.94 | +0 | sky | 하늘의 문 앞이다. 무릎을 꿇어라. |
| `boss_rage_1` | Kang | `8G6jifm9f1BhHXadvwOt` | 5 | 0.25 / 0.85 / 0.7 / 1.05 | -1 | stone | 여기까지 올 줄은, 몰랐다! |
| `boss_rage_2` | Kang | `8G6jifm9f1BhHXadvwOt` | 4 | 0.25 / 0.85 / 0.7 / 1.08 | -1 | stone | 이제 봐주지 않겠다! |
| `boss_down_1` | Kang | `8G6jifm9f1BhHXadvwOt` | 7 | 0.35 / 0.85 / 0.5 / 0.92 | -1 | stone | 크윽… 위로, 가라… |
| `boss_down_2` | Kang | `8G6jifm9f1BhHXadvwOt` | 2 | 0.4 / 0.85 / 0.45 / 0.92 | -1 | stone | 탑이… 너를, 인정한다… |
| `ult_enh` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 2 | 0.3 / 0.85 / 0.65 / 1.08 | +2.5 | 짧은 방 | 꿰뚫어라! |
| `ult_ele` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 5 | 0.3 / 0.85 / 0.65 / 1.08 | +2.5 | 짧은 방 | 하늘이여, 내려와라! |
| `ult_sha` | Sora | `5noSSKG5KQwana5XWuBY` | 6 | 0.35 / 0.85 / 0.55 / 1.02 | 0 | 짧은 방 (전투) | 어둠은, 내 편이다. |
| `ult_sum` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 3 | 0.3 / 0.85 / 0.65 / 1.08 | +2.5 | 짧은 방 | 일어나라, 나의 군세여! |
| `relay_1` | Sora | `5noSSKG5KQwana5XWuBY` | 5 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | 여기는 중계소. 신호, 아직 살아 있습니다. |
| `relay_2` | Sora | `5noSSKG5KQwana5XWuBY` | 3 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | 기록 수신. 발자국을 이어 적겠습니다. |
| `relay_3` | Sora | `5noSSKG5KQwana5XWuBY` | 2 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | 교신 상태 불량. 그래도, 듣고 있습니다. |
| `relay_4` | Sora | `5noSSKG5KQwana5XWuBY` | 5 | 0.5 / 0.85 / 0.3 / 1.08 | 0 | 무전 | 무사히 돌아오십시오. 수첩은 제가 지키겠습니다. |
| `saga_g1_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 2 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | E급 승급 확인. 전직 인가가 내려왔습니다. |
| `saga_g1_hero` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 2 | 0.4 / 0.85 / 0.5 / 1.05 | +2 | 짧은 방 | 셋 중 하나. 고르면 끝까지 간다. |
| `saga_g2_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 2 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | 더는 오를 수 없습니다. 지금은. |
| `saga_g2_hero` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 3 | 0.4 / 0.85 / 0.5 / 1.05 | +2 | 짧은 방 | 내려간다. 배운 건 전부 들고. |
| `saga_g3_kang` | Kang | `8G6jifm9f1BhHXadvwOt` | 2 | 0.45 / 0.85 / 0.4 / 0.98 | -2 | stone | 더 올라가 봐야… 나처럼 된다. |
| `saga_g3_hero` | Kang (헌터) | `8G6jifm9f1BhHXadvwOt` | 1 | 0.4 / 0.85 / 0.5 / 1.0 | +2 | 짧은 방 | 그래도 간다. |
| `saga_g3_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 3 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | 2차 전직, 기록했습니다. 이 이름은 회귀해도 남습니다. |
| `saga_g4_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 5 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | B급 확인. 2차 각성 인가. |
| `saga_p1_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 2 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | S급 확인. 천공의 문이 열립니다. |
| `saga_c1_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 3 | 0.65 / 0.85 / 0.1 / 1.12 | 0 | 넓은 띠 | 정점의 인장, 하나. |
| `saga_c2_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 4 | 0.65 / 0.85 / 0.1 / 1.12 | 0 | 넓은 띠 | 정점의 인장, 둘. |
| `saga_c3_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 2 | 0.65 / 0.85 / 0.1 / 1.12 | 0 | 넓은 띠 | 정점의 인장, 셋. 용의 심장이 뜁니다. |
| `saga_g5_kang` | Kang | `8G6jifm9f1BhHXadvwOt` | 5 | 0.45 / 0.85 / 0.4 / 1.08 | -3 | sky | 위는… 없다. 여기가, 끝이다. |
| `saga_g5_sora` | Sora | `5noSSKG5KQwana5XWuBY` | 5 | 0.6 / 0.85 / 0.15 / 1.1 | 0 | 무전 | 정상 도달. 길은 둘입니다. |
