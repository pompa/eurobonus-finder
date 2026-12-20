# EuroBonus Finder

EuroBonus Finder is an iOS app with a Safari extension. It shows which shops are EuroBonus partners and helps you earn points through SAS Online Shopping.

This project is not an SAS product.

## Functions

- Google results: The extension puts a mark on each partner. Product cards show the points and a price rank.
- Partner websites: The EB pill shows the necessary step. Tap it to start point tracking.
- Markets: Sweden, Norway, Denmark and Finland.

## Structure

| Folder | Contents |
| --- | --- |
| `EuroBonus Finder/` | The iOS app and the Safari extension |
| `apps/web/` | The website and the campaigns API |
| `packages/utils/` | Code that the app, the extension and the API share |
| `scripts/` | Release scripts |

## Build

Web and API:

```bash
pnpm install
```

```bash
pnpm run dev
```

```bash
pnpm run check
```

App and extension:

1. Go to the `EuroBonus Finder` folder.
2. Run `xcodegen` to make the Xcode project.
3. Open the project in Xcode and run the `EuroBonus Finder` scheme.

## Release

Run `scripts/cut-release.sh`. The script makes a tag. Xcode Cloud then builds the app and sends it to TestFlight.

## Terms

Refer to [GLOSSARY.md](GLOSSARY.md) for the approved terms.

## License

MIT. Refer to [LICENSE](LICENSE).
