# Third-party notices

## CLIProxyAPI SDK

`usage-audit` depends on `github.com/router-for-me/CLIProxyAPI/v8` at **v8.0.72**, downloaded through Go modules rather than vendored into this repository. Upstream source and its license are available at [router-for-me/CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI/tree/v8.0.72). The host binary is not distributed in this source repository.

## Bundled fonts

The embedded dashboard serves local WOFF2 assets. Copyright information below is read from the bundled font name tables; the full SIL Open Font License 1.1 is included next to the files in `internal/plugin/assets/fonts/`.

| Font | Copyright | License |
|---|---|---|
| SUIT Regular / SemiBold | Copyright © 2022 Sun. | [OFL-SUIT.txt](internal/plugin/assets/fonts/OFL-SUIT.txt) |
| Manrope Variable | Copyright 2019 The Manrope Project Authors | [OFL-Manrope.txt](internal/plugin/assets/fonts/OFL-Manrope.txt) |

[SUIT upstream](https://github.com/sunn-us/SUIT) · [Manrope family](https://github.com/google/fonts/tree/main/ofl/manrope) · [Asset provenance](internal/plugin/assets/fonts/PROVENANCE.txt).

The repository's own source code is licensed under the MIT License (see [LICENSE](LICENSE)). The CLIProxyAPI SDK and the bundled fonts above keep their own licenses.

## Provider marks

The dashboard embeds SVG marks from `@lobehub/icons-static-svg` 1.107.0. The MIT notice is included in `internal/plugin/style.css`.
