import Foundation

/// Links from the app to eurobonus.pompa.se. The tags tell the site's statistics
/// (OpenPanel) that a visit came from the app and from which screen, nothing
/// about the user. OpenPanel shows `utm_source` as the referrer's name.
enum Website {
    /// The screen a link is on, sent as `utm_campaign`.
    enum Source: String {
        case setup, settings, troubleshoot, about
    }

    static func url(_ path: String, from source: Source, fragment: String? = nil) -> URL {
        var components = URLComponents(string: "https://eurobonus.pompa.se")!
        components.path = path
        components.queryItems = [
            URLQueryItem(name: "utm_source", value: "ebfinder-app"),
            URLQueryItem(name: "utm_medium", value: "app"),
            URLQueryItem(name: "utm_campaign", value: source.rawValue),
        ]
        components.fragment = fragment
        return components.url!
    }
}
