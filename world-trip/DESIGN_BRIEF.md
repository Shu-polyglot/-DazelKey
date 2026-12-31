# Design brief

A diorama picture book (70%) with travel-poster panels (20%) on a toy globe (10%). Control before quantity.

| | |
|---|---|
| Colours | sea `#78B7C9`, deep sea `#477F98`, grass `#8BAE78`, terrain `#C9B58C`, sand `#E8D4A8`, stone `#A7A39A`, roof `#C97955`, wood `#8B6248`, building `#F0E4CC`, paper `#F7F3EA`, text `#28343A`, accent `#E5A34D` |
| Travelers | red `#C9604F`, teal `#4F9C98`, violet `#8674A6`, yellow `#E5A34D` |
| Pink | only for hot spots, the destination panel and the main button (`#C04F68`, dark enough for white text) |
| Type | Manrope and Noto Sans JP |
| Panels | paper, opaque. No glass, no blur, no bloom |
| Camera | field of view 35, 52 degrees down; lower for the line-up on arrival, steeper for the map |
| Motion | `cubic-bezier(.22,1,.36,1)`; full-screen pages between scenes, at the lengths in `src/pace.ts` |
| People | about 2.6 heads tall |
| Towns | one landmark each, at most four houses |
| Phone | 390 x 844, cards and choices in a sheet at the bottom |

One question at a time: the bubble asks it, the sheet holds the only answers that are allowed now.
