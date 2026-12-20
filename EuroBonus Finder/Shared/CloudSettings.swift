import Foundation

// Compiled into both the app and the extension: what follows the user to their
// other devices, in the iCloud key-value store. One key:
//
//   market   app — the market picked in Setup or Settings, once Setup is finished
//
// The App Group stays the source the extension reads (`setup.market`); iCloud
// only carries the choice between devices. The app reconciles the two on
// launch and whenever iCloud brings a change. The extension handler falls back
// to iCloud while the App Group has no market yet: a device (an iPad, or a Mac
// running the iPhone app) that got the extension through Safari's "Share
// across devices" before the app was ever opened there.
//
// Device state stays per device: whether Setup was finished, Safari's grants,
// Tutorial progress.

enum CloudSettings {
    /// `NSUbiquitousKeyValueStore` is documented thread-safe, it just isn't marked `Sendable`.
    nonisolated(unsafe) static let store = NSUbiquitousKeyValueStore.default
    nonisolated private static let marketKey = "market"

    /// The market last picked on any of the user's devices, or nil if none was.
    nonisolated static var market: Market? {
        store.string(forKey: marketKey).flatMap(Market.init(rawValue:))
    }

    /// Shares this device's market once Setup is finished: before that it may be
    /// only the preselected guess, which must not overwrite a real choice.
    static func save(_ setup: Setup) {
        guard setup.finishedAt != nil, let market = setup.market, market != self.market else { return }
        store.set(market.rawValue, forKey: marketKey)
    }

    /// iCloud's market wins over this device's; with none in iCloud yet, this
    /// device's is shared (users from before sync).
    static func reconcile() {
        let local = UserDefaults.shared.decode(Setup.self, forKey: SharedDefaultsKey.setup) ?? Setup()
        guard let cloud = market else { return save(local) }
        guard cloud != local.market else { return }
        UserDefaults.shared.update(SharedDefaultsKey.setup, fallback: Setup()) { $0.market = cloud }
    }
}
