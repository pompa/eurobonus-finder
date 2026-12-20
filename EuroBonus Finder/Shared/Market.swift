import Foundation

/// The user's EuroBonus market — picks which Market's Campaigns the extension loads.
/// Independent of UI language. Stored in the App Group as `setup.market`;
/// absent means `.se` (pre-market users were Swedish).
enum Market: String, CaseIterable, Identifiable, Codable {
    case se, no, dk, fi

    var id: String { rawValue }

    /// Country name in the app's active UI language.
    var name: String {
        let locale = Locale(identifier: Bundle.main.preferredLocalizations.first ?? "en")
        return locale.localizedString(forRegionCode: rawValue.uppercased()) ?? rawValue.uppercased()
    }

    /// The device region if it's a supported market, otherwise Sweden.
    static var deviceDefault: Market {
        Locale.current.region.flatMap { Market(rawValue: $0.identifier.lowercased()) } ?? .se
    }

    /// Stores a market unless one was already chosen: the one picked on another
    /// of the user's devices (iCloud), else the device region.
    static func preselectDeviceDefault() {
        UserDefaults.shared.update(SharedDefaultsKey.setup, fallback: Setup()) {
            if $0.market == nil { $0.market = CloudSettings.market ?? deviceDefault }
        }
    }
}
