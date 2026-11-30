# Libros y abreviaciones probadas

Esta tabla muestra los 66 nombres completos comprobados en cada idioma y una selección de abreviaciones españolas probadas. Las variantes provienen de los datos de OpenBible 4.0.0; las regex completas están en `src/data.json`. No es una lista exhaustiva de todas las variantes regionales. El capítulo y el versículo se escriben después de un espacio.

| Libro en español | Libro en inglés | Abreviaciones españolas probadas |
|---|---|---|
| Génesis | Genesis | Gn, Gén. |
| Éxodo | Exodus | Ex |
| Levítico | Leviticus | Lv |
| Números | Numbers | Núm. |
| Deuteronomio | Deuteronomy | Dt |
| Josué | Joshua | Jos. |
| Jueces | Judges | Jue |
| Rut | Ruth | Rt |
| 1 Samuel | 1 Samuel | 1 S |
| 2 Samuel | 2 Samuel | II Sam. |
| 1 Reyes | 1 Kings | 1 R |
| 2 Reyes | 2 Kings | 2 Re |
| 1 Crónicas | 1 Chronicles | 1 Cr |
| 2 Crónicas | 2 Chronicles | II Crónicas |
| Esdras | Ezra | Esd |
| Nehemías | Nehemiah | Neh |
| Ester | Esther | Est |
| Job | Job | Job |
| Salmos | Psalms | Sal |
| Proverbios | Proverbs | Pr |
| Eclesiastés | Ecclesiastes | Ec |
| Cantar de los Cantares | Song of Solomon | Cnt |
| Isaías | Isaiah | Is |
| Jeremías | Jeremiah | Jer |
| Lamentaciones | Lamentations | Lm |
| Ezequiel | Ezekiel | Ez |
| Daniel | Daniel | Dn |
| Oseas | Hosea | Os |
| Joel | Joel | Jl |
| Amós | Amos | Am |
| Abdías | Obadiah | Abd |
| Jonás | Jonah | Jon |
| Miqueas | Micah | Miq |
| Nahúm | Nahum | Nah |
| Habacuc | Habakkuk | Hab |
| Sofonías | Zephaniah | Sof |
| Hageo | Haggai | Hag |
| Zacarías | Zechariah | Zac |
| Malaquías | Malachi | Mal |
| Mateo | Matthew | Mt |
| Marcos | Mark | Mr |
| Lucas | Luke | Lc |
| Juan | John | Jn |
| Hechos | Acts | Hch |
| Romanos | Romans | Ro |
| 1 Corintios | 1 Corinthians | 1 Co |
| 2 Corintios | 2 Corinthians | II Cor |
| Gálatas | Galatians | Gál |
| Efesios | Ephesians | Ef |
| Filipenses | Philippians | Fil |
| Colosenses | Colossians | Col |
| 1 Tesalonicenses | 1 Thessalonians | 1 Ts |
| 2 Tesalonicenses | 2 Thessalonians | 2 Tes |
| 1 Timoteo | 1 Timothy | 1 Ti |
| 2 Timoteo | 2 Timothy | II Tim |
| Tito | Titus | Tit |
| Filemón | Philemon | Flm |
| Hebreos | Hebrews | Heb |
| Santiago | James | Stg |
| 1 Pedro | 1 Peter | 1 P |
| 2 Pedro | 2 Peter | 2 Pe |
| 1 Juan | 1 John | I Jn |
| 2 Juan | 2 John | II Jn |
| 3 Juan | 3 John | III Jn |
| Judas | Jude | Jud |
| Apocalipsis | Revelation | Ap |

Entre las inglesas se probaron, por ejemplo, Gen, Exod, Lev, Num, Deut, Josh, Judg, Rth, I Sam., II Sam, 1 Kgs, 2 Chr, Esth, Ps, Eccl, Song, Ezek, Obad, Matt, Mk, Lk, Jn, 1 Cor, 1 Thess, Phlm, Jas, 1 Pet, 3 Jn y Rev. La tabla independiente y los casos completos están en tests/fixtures.ts y tests/edge.test.ts.

No se convierten nombres sin números de capítulo. Las abreviaciones de una letra se excluyen salvo las numeradas. Las formas is, am, he, so, la y es en minúsculas se excluyen por ambigüedad. Las abreviaciones compartidas por ambos idiomas utilizan la preferencia de idioma configurada. No se intenta distinguir semánticamente un nombre de persona de un libro.
