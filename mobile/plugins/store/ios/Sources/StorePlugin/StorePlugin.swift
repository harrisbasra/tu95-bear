import Capacitor
import StoreKit

// In-app purchases with StoreKit 2, for one non-consumable product: Remove ads.
// JavaScript (3d/src/g_ads.js, APPADS) calls it as Capacitor.Plugins.Store:
//   products({ids}) -> {products: [{id, price, title}]}
//   buy({id}) -> {state: 'purchased' | 'cancelled' | 'pending'}
//   owned() -> {ids: [...]}    the products the Apple account owns now (verified transactions)
//   restore() -> {ids: [...]}  syncs with the App Store first (may ask the person to sign in)
// Apple handles the payment; the game only learns which products are owned.
@objc(StorePlugin)
public class StorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StorePlugin"
    public let jsName = "Store"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "owned", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    private var updates: Task<Void, Never>?

    override public func load() {
        // purchases finished outside the app (Ask to Buy, a refund) arrive here
        updates = Task.detached { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result {
                    await t.finish()
                    self?.notifyListeners("owned", data: ["ids": await StorePlugin.ownedIds()])
                }
            }
        }
    }

    deinit { updates?.cancel() }

    static func ownedIds() async -> [String] {
        var ids: [String] = []
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.revocationDate == nil { ids.append(t.productID) }
        }
        return ids
    }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let list = try await Product.products(for: ids)
                call.resolve(["products": list.map { ["id": $0.id, "price": $0.displayPrice, "title": $0.displayName] }])
            } catch { call.reject(error.localizedDescription) }
        }
    }

    @objc func buy(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("No product id") }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first else { return call.reject("Product not found") }
                switch try await product.purchase() {
                case .success(let result):
                    guard case .verified(let t) = result else { return call.reject("The purchase could not be verified") }
                    await t.finish()
                    call.resolve(["state": "purchased"])
                case .userCancelled: call.resolve(["state": "cancelled"])
                case .pending: call.resolve(["state": "pending"])
                @unknown default: call.resolve(["state": "cancelled"])
                }
            } catch { call.reject(error.localizedDescription) }
        }
    }

    @objc func owned(_ call: CAPPluginCall) {
        Task { call.resolve(["ids": await StorePlugin.ownedIds()]) }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync() } catch { return call.reject(error.localizedDescription) }
            call.resolve(["ids": await StorePlugin.ownedIds()])
        }
    }
}
