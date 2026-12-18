# Writing questions

Each `.txt` file in `questions/` holds one question per line. Blank lines and lines starting with `#` are ignored. Fields are separated by ` | `:

```
reference | type | difficulty | category | question | answer | options | evidence
```

Example:

```
Genesis 6:14 | mc | easy | characters | Out of what wood did God tell Noah to build the ark? | Gopher wood | Cedar wood; Acacia wood; Olive wood | Make thee an ark of gopher wood
```

| Field | Rules |
|---|---|
| reference | `Book chapter:verse` or `Book chapter:verse-verse`, with the book named as in the KJV list (`1 Samuel`, `Song of Solomon`, `Psalms`). Cite the verse(s) that prove the answer. |
| type | `mc` multiple choice · `tf` true or false · `fib` fill in the blank · `who_said` who said it? · `which_book` which book? |
| difficulty | `easy` (children and new readers) · `medium` · `hard` (experienced quizzers, competitions) |
| category | One of the keys in `src/lib/catalog.ts` (`characters`, `women`, `kings`, `miracles`, `parables`, `life-of-jesus`, `verses`, ...). Add a new category there first. |
| question | For `fib`, mark the blank with `____`. For `tf`, start with "True or false:". |
| answer | The correct answer. For `tf`: `True` or `False`. Extra accepted answers for typed questions go after `/`: `John the Baptist/John`. |
| options | Wrong answers for choice questions, separated by `;` (2 to 5). Leave empty for `tf` and `fib`. |
| evidence | Exact words from the cited KJV verse that support the answer. Several phrases can be separated by `;`; all must appear. Case, punctuation and KJV hyphens (`Beth-lehem`) are ignored. |

## What makes a good question

- **One defensible answer.** If thoughtful Christians could argue for two answers, rewrite it or leave it out.
- **Answerable from the cited verse.** No traditions, dates or names that the text does not state (for example, the Bible does not say there were three wise men).
- **Wrong options that are clearly wrong**, but plausible. Do not use an option that is also true elsewhere in Scripture unless the question rules it out ("In Matthew 14...").
- **No doctrinal disputes** in the default bank.
- **Quote the KJV** for fill-in-the-blank and verse questions.

After editing, run `npm run bank:build`. Any failure is reported with the file and line number. Then `npm run bank:review` to approve the new questions.
