import Testing

@testable import HPDesign

struct ToastTests {
  @Test func plainToastIsShort() {
    #expect(Toast("Saved").duration() == .seconds(2.5))
    #expect(Toast("Saved").duration(assistiveTechnology: true) == .seconds(5))
  }

  /// "Повернути" after delete (TODAY-04) needs time to reach.
  @Test func toastWithActionStaysLonger() {
    let toast = Toast("Deleted", action: ToastAction("Undo") {})
    #expect(toast.duration() == .seconds(5))
    #expect(toast.duration(assistiveTechnology: true) == .seconds(10))
  }

  @Test func shatteredIsAQuip() {
    let toast = Toast.shattered
    #expect(toast.style == .quip)
    #expect(toast.message.key == "quip.shattered")
  }

  @Test func equalityIsByIdentity() {
    #expect(Toast("Same") != Toast("Same"))
  }
}
