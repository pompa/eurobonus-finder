import Foundation

/// The Test page: the Verify page on eurobonus.pompa.se, which Setup opens in
/// Safari to confirm the extension runs on every website. The app's language
/// picks the translation (the site has English and Swedish).
enum TestPage {
    private static var language: String { Bundle.main.preferredLocalizations.first ?? "en" }

    /// With `setup`, `#ebfSetup` makes the extension show its banner there and
    /// re-report its grants even when they haven't changed.
    static func url(from source: Website.Source, setup: Bool) -> URL {
        let path = language == "sv" ? "/sv/verify/" : "/verify/"
        return Website.url(path, from: source, fragment: setup ? "ebfSetup" : nil)
    }

    /// Apple's "Get extensions to customize Safari on iPhone", in the app's
    /// language. The region is Apple's URL convention, not the user's market.
    static var appleSupportURL: URL {
        let locale = switch language {
        case "sv": "sv-se"
        case "da": "da-dk"
        case "nb": "no-no"
        case "fi": "fi-fi"
        default: "en-us"
        }
        return URL(string: "https://support.apple.com/\(locale)/102343")!
    }

    static let supportEmail = URL(string: "mailto:support+ebfinder@pompa.se")!
}
