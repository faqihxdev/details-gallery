# Roadmap

- **Soft limits counts code units, not characters.** `src/cards/soft-limits/BioField.svelte` uses `value.length` and `value.slice(0, LIMIT)`, so 👩‍💻 counts as 5 and a bio of 99 letters and that emoji reports "4 characters too many". Count and cut by grapheme with `Intl.Segmenter`. Found by Opus and Astra on 2026-12-20; the Whole characters candidate teaches the same fix.
