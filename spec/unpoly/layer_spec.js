const u = up.util
const e = up.element

describe('up.layer', function() {

  describe('JavaScript', function() {

    beforeEach(function() { // Provoke concurrency issues by enabling animations, but don't slow down tests too much
      up.motion.config.duration = 5
    })

    require('./layer_open_spec')

    describe('up.internal.buildLayer()', function() {

      it('merges all applicable layer configs', function() {
        up.layer.config.any.class = 'from-any'
        up.layer.config.overlay.align = 'from-overlay'
        up.layer.config.drawer.size = 'from-drawer'

        const layer = up.internal.buildLayer({ mode: 'drawer' })

        expect(layer.class).toBe('from-any')
        expect(layer.align).toBe('from-overlay')
        expect(layer.size).toBe('from-drawer')
      })

      it('prioritizes the config for a particular mode over the config for all overlays or any modes', function() {
        up.layer.config.any.align = 'from-any'
        up.layer.config.overlay.align = 'from-overlay'
        up.layer.config.overlay.class = 'from-overlay'
        up.layer.config.drawer.class = 'from-drawer'

        const layer = up.internal.buildLayer({ mode: 'drawer' })

        expect(layer.align).toBe('from-overlay')
        expect(layer.class).toBe('from-drawer')
      })

      if (up.migrate.loaded) {
        it('prints a deprecation warning if the user configured { historyVisible } (which is now { history })', function() {
          up.layer.config.overlay.historyVisible = false
          const warnSpy = up.migrate.warn.mock()
          up.internal.buildLayer({ mode: 'drawer' })
          expect(warnSpy).toHaveBeenCalled()
        })

        it('renames a deprecated key that the user configured, like { closeLabel } (which is now { dismissLabel })', function() {
          up.layer.config.overlay.closeLabel = 'Close'
          up.layer.config.modal.dismissable = 'button key'
          const warnSpy = up.migrate.warn.mock()

          const layer = up.internal.buildLayer({ mode: 'modal' })

          expect(layer.dismissLabel).toBe('Close')
          expect(layer.dismissible).toMatchList(['button', 'key'])
          expect(warnSpy).toHaveBeenCalledWith(jasmine.anything(), 'closeLabel', 'dismissLabel', 'up.layer.config.overlay')
          expect(warnSpy).toHaveBeenCalledWith(jasmine.anything(), 'dismissable', 'dismissible', 'up.layer.config.modal')
        })

        it('only prints a warning once when the user configured a deprecated key again after opening a layer', function() {
          const errorSpy = up.internal.printToError.mock()

          up.layer.config.modal.closable = false
          up.internal.buildLayer({ mode: 'modal' })
          up.layer.config.modal.closable = false
          up.internal.buildLayer({ mode: 'modal' })

          expect(up.layer.config.modal).not.toHaveKey('closable')
          expect(up.layer.config.modal.dismissible).toBe(false)
          expect(errorSpy.calls.count()).toBe(1)
          expect(up.internal.sprintf(...errorSpy.calls.argsFor(0).slice(1))).toBe('Property { closable } has been renamed to { dismissible } (found in up.layer.config.modal)')
        })

        describe('when Unpoly boots', function() {
          it('renames deprecated keys in all mode configs, so the warning appears before the first overlay opens', function() {
            up.layer.config.popup.closeLabel = 'Close'
            up.layer.config.any.historyVisible = false
            const warnSpy = up.migrate.warn.mock()

            up.migrate.fixLayerConfigs()

            expect(up.layer.config.popup).not.toHaveKey('closeLabel')
            expect(up.layer.config.popup.dismissLabel).toBe('Close')
            expect(up.layer.config.any).not.toHaveKey('historyVisible')
            expect(up.layer.config.any.history).toBe(false)
            expect(warnSpy).toHaveBeenCalledWith(jasmine.anything(), 'closeLabel', 'dismissLabel', 'up.layer.config.popup')
            expect(warnSpy).toHaveBeenCalledWith(jasmine.anything(), 'historyVisible', 'history', 'up.layer.config.any')
          })
        })
      }
    })

    describe('up.layer.accept()', function() {
      it('closes the current layer', function() {
        const acceptSpy = spyOn(up.layer.current, 'accept')
        up.layer.accept({ option: 'value' })
        expect(acceptSpy).toHaveBeenCalledWith({ option: 'value' })
      })
    })

    // There are more specs for Overlay#accept()

    describe('up.layer.dismiss()', function() {
      it('closes the current layer', function() {
        const dismissSpy = spyOn(up.layer.current, 'dismiss')
        up.layer.dismiss({ option: 'value' })
        expect(dismissSpy).toHaveBeenCalledWith({ option: 'value' })
      })
    })

    // There are more specs for Overlay#dismiss()

    describe('up.layer.dismissOverlays()', function() {

      it('dismisses all overlays', function() {
        makeLayers(3)

        expect(up.layer.count).toBe(3)

        up.layer.dismissOverlays()

        expect(up.layer.count).toBe(1)
        expect(up.layer.isRoot()).toBe(true)
      })

      it('dismisses each overlay with the given value', function() {
        makeLayers(3)
        const listener = jasmine.createSpy('up:layer:dismissed listener')
        up.on('up:layer:dismissed', listener)

        up.layer.dismissOverlays('dismissal value')

        expect(listener.calls.count()).toBe(2)
        expect(listener.calls.argsFor(0)[0].value).toBe('dismissal value')
        expect(listener.calls.argsFor(1)[0].value).toBe('dismissal value')
      })

      it('manipulates the layer stack synchronously', function() {
        makeLayers(2)

        expect(up.layer.count).toBe(2)

        up.layer.dismissOverlays()

        expect(up.layer.count).toBe(1)
      })

      it('does nothing when no overlay is open', function() {
        const dismissOverlays = () => up.layer.dismissOverlays()
        expect(dismissOverlays).not.toThrowError()
      })

      it('stops dismissing overlays when any overlay prevents its dismissal', function() {
        makeLayers(5)
        // The third layer will prevent its dismissal
        up.layer.get(2).on('up:layer:dismiss', (event) => event.preventDefault())

        const dismissOverlays = () => up.layer.dismissOverlays()
        expect(dismissOverlays).toAbort()

        expect(up.layer.count).toBe(3)
      })
    })

    describe('up.layer.sync()', function() {

      // With CSS anchor positioning, the popup follows its origin without a sync.
      describeFallback('canAnchorPositioning', function() {
        it('moves a popup back to its origin after JavaScript moved the origin', async function() {
          const [origin] = htmlFixtureList('<a href="#" style="position: absolute; left: 30px; top: 70px">origin</a>')
          const popup = await up.layer.open({ mode: 'popup', origin, position: 'bottom', align: 'left', content: 'popup content', animation: false })

          origin.style.left = '130px'
          origin.style.top = '170px'
          expect(popup.element.getBoundingClientRect().left).not.toBeAround(origin.getBoundingClientRect().left, 1)

          up.layer.sync()

          expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
          expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        })
      })

      it('re-attaches an overlay that was removed from the DOM', async function() {
        const modal = await up.layer.open({ mode: 'modal', content: 'modal content', animation: false })
        modal.element.remove()

        up.layer.sync()

        expect(modal).toBeAlive()
        expect(modal.element.parentElement).toBe(document.body)
      })
    })

    describe('up.layer.get()', function() {

      describe('for an element', function() {

        it("returns the element's layer", function() {
          makeLayers(3)
          expect(up.layer.get(up.layer.get(1).element)).toBe(up.layer.get(1))
        })

        it('returns a missing value if the element is detached', function() {
          const element = e.createFromSelector('.element')
          expect(element).toBeDetached()

          expect(up.layer.get(element)).toBeMissing()
        })

        it('returns a missing value for an element attached to a closed layer', async function() {
          const overlay = await up.layer.open({ fragment: '<div id="foo"></div' })
          expect(up.layer.isOverlay()).toBe(true)
          const elementInClosingOverlay = overlay.getFirstSwappableElement()
          expect(elementInClosingOverlay.id).toBe('foo')

          up.layer.accept(null, { animation: false })

          await wait(50)

          expect(document).not.toHaveSelector('up-modal')
          expect(up.layer.get(elementInClosingOverlay)).toBeMissing()
        })

        it('returns a missing value for an element attached to a closing layer that is still in its close animation', async function() {
          const overlay = await up.layer.open({ fragment: '<div id="foo"></div' })
          expect(up.layer.isOverlay()).toBe(true)
          const elementInClosingOverlay = overlay.getFirstSwappableElement()
          expect(elementInClosingOverlay.id).toBe('foo')

          up.layer.accept(null, { animation: 'fade-out', duration: 200 })

          await wait(50)

          expect(document).toHaveSelector('up-modal.up-destroying')
          expect(up.layer.get(elementInClosingOverlay)).toBeMissing()
        })
      })

      describe('for an up.Layer', function() {
        it('returns the given layer', function() {
          makeLayers(3)
          const layer = up.layer.get(1)
          expect(layer).toEqual(jasmine.any(up.Layer))
          expect(up.layer.get(layer)).toBe(layer)
        })
      })

      describe('for a layer name like "parent"', function() {
        it('returns the layer matching that name', function() {
          makeLayers(2)
          expect(up.layer.get('parent')).toBe(up.layer.root)
        })
      })

      describe('for a number', function() {

        it('returns the layer with the given index', function() {
          makeLayers(2)

          const [root, overlay] = up.layer.stack

          expect(up.layer.get(0)).toBe(root)
          expect(up.layer.get(1)).toBe(overlay)
        })

        it('returns a missing value if no layer with the given index exists', function() {
          makeLayers(2)

          expect(up.layer.get(2)).toBeMissing()
        })
      })

      describe('for undefined', function() {
        it('returns the current layer', function() {
          makeLayers(2)

          expect(up.layer.get(undefined)).toBe(up.layer.front)
        })
      })
    })

    describe('up.layer.stack', function() {
      it('returns an array-like object of all layers, starting with the root layer, for easy access to the entire stack', function() {
        makeLayers(2)
        expect(up.layer.count).toBe(2)
        expect(up.layer.stack[0]).toBe(up.layer.root)
        expect(up.layer.stack[1]).toBe(up.layer.front)
      })
    })

    describe('up.layer.count', function() {

      it('returns 1 if no overlay is open', function() {
        expect(up.layer.count).toBe(1)
      })

      it('returns 2 if one overlay is open', function() {
        makeLayers(2)

        expect(up.layer.count).toBe(2)
      })
    })

    describe('attachedCount of the layer stack', function() {

      it('counts the open layers', function() {
        makeLayers(3)

        expect(up.layer.root.stack.attachedCount).toBe(3)
      })

      it('counts a closed overlay until its element is removed after its exit animation', async function() {
        // A real close animation keeps the closed overlay's element in the DOM.
        const overlay = await up.layer.open({ closeAnimation: 'fade-out', closeDuration: 300 })
        await wait()
        expect(up.layer.root.stack.attachedCount).toBe(2)

        overlay.dismiss()

        expect(overlay.element).toHaveClass('up-destroying')
        expect(up.layer.count).toBe(1)
        expect(up.layer.root.stack.attachedCount).toBe(2)

        await wait(400)

        expect(overlay.element).toBeDetached()
        expect(up.layer.root.stack.attachedCount).toBe(1)
      })
    })

    describe('up.layer.getAll()', function() {

      describe('for "any"', function() {

        it('returns a reversed list of all layers', function() {
          makeLayers(3)
          expect(up.layer.getAll('any')).toEqual([up.layer.get(2), up.layer.get(1), up.layer.get(0)])
        })

        it('returns the current layer first so that is preferred for element lookups', function() {
          makeLayers(3)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('any')).toEqual([up.layer.get(1), up.layer.get(2), up.layer.get(0)]))
        })
      })

      describe('for an element', function() {
        it("returns an array of the given element's layer", function() {
          makeLayers(3)
          expect(up.layer.getAll(up.layer.get(1).element)).toEqual([up.layer.get(1)])
        })
      })

      describe('for an up.Layer', function() {
        it('returns an array of the given up.Layer', function() {
          makeLayers(3)
          const layer = up.layer.get(1)
          expect(layer).toEqual(jasmine.any(up.Layer))
          expect(up.layer.getAll(layer)).toEqual([layer])
        })
      })

      describe('for an array of up.Layer objects', function() {
        it('returns an array with the same objects', function() {
          makeLayers(3)
          const array = [up.layer.get(1), up.layer.get(2)]
          expect(up.layer.getAll(array)).toEqual([up.layer.get(1), up.layer.get(2)])
        })
      })

      describe('for "new"', function() {
        it('returns ["new"], which is useful for passing through the { layer } option when opening a new layer', function() {
          expect(up.layer.getAll('new')).toEqual(['new'])
        })
      })

      describe('for "closest"', function() {

        it('returns the current layer and its ancestors', function() {
          makeLayers(3)
          expect(up.layer.getAll('closest')).toEqual([up.layer.get(2), up.layer.get(1), up.layer.get(0)])
        })

        it('honors a temporary current layer', function() {
          makeLayers(3)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('closest')).toEqual([up.layer.get(1), up.layer.get(0)]))
        })
      })

      describe('for "parent"', function() {

        it("returns an array of the current layer's parent layer", function() {
          makeLayers(3)
          expect(up.layer.getAll('parent')).toEqual([up.layer.get(1)])
        })

        it('returns an empty array if the current layer is the root layer', function() {
          expect(up.layer.getAll('parent')).toEqual([])
        })

        it('honors a temporary current layer', function() {
          makeLayers(3)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('parent')).toEqual([up.layer.get(0)]))
        })
      })

      describe('for "child"', function() {

        it("returns an array of the current layer's child layer", function() {
          makeLayers(3)
          up.layer.root.asCurrent(() => expect(up.layer.getAll('child')).toEqual([up.layer.get(1)]))
        })

        it('returns an empty array if the current layer is the front layer', function() {
          expect(up.layer.getAll('child')).toEqual([])
        })
      })

      describe('for "descendant"', function() {
        it("returns the current layer's descendant layers", function() {
          makeLayers(4)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('descendant')).toEqual([up.layer.get(2), up.layer.get(3)]))
        })
      })

      describe('for "subtree"', function() {
        it("returns the current layer and its descendant layers", function() {
          makeLayers(3)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('subtree')).toEqual([up.layer.get(1), up.layer.get(2)]))
        })
      })

      describe('for "ancestor"', function() {

        it("returns the current layer's ancestor layers", function() {
          makeLayers(3)
          expect(up.layer.getAll('ancestor')).toEqual([up.layer.get(1), up.layer.get(0)])
        })

        it('honors a temporary current layer', function() {
          makeLayers(3)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('ancestor')).toEqual([up.layer.get(0)]))
        })
      })

      describe('for "root"', function() {
        it("returns an array of the root layer", function() {
          makeLayers(2)
          expect(up.layer.getAll('root')).toEqual([up.layer.root])
        })
      })

      if (up.migrate.loaded) {
        describe('for "page"', function() {
          it("returns an array of the root layer, which used to be called 'page' in older Unpoly versions", function() {
            makeLayers(2)
            expect(up.layer.getAll('page')).toEqual([up.layer.root])
          })
        })
      }

      describe('for "front"', function() {

        it("returns an array of the front layer", function() {
          makeLayers(2)
          expect(up.layer.getAll('front')).toEqual([up.layer.get(1)])
        })

        it("is not affected by a temporary current layer", function() {
          makeLayers(2)
          up.layer.root.asCurrent(() => expect(up.layer.getAll('front')).toEqual([up.layer.get(1)]))
        })
      })

      describe('for "origin"', function() {

        it("returns an array of the layer of the { origin } element", function() {
          makeLayers(3)
          expect(up.layer.getAll('origin', { origin: up.layer.get(1).element })).toEqual([up.layer.get(1)])
        })

        it("returns an empty list if if no { origin } was passed", function() {
          expect(up.layer.getAll('origin')).toEqual([])
        })
      })

      describe('for "current"', function() {

        it("returns an array of the front layer", function() {
          makeLayers(2)
          expect(up.layer.getAll('current')).toEqual([up.layer.get(1)])
        })

        it("returns an array of a { baseLayer } option", function() {
          makeLayers(2)
          expect(up.layer.getAll('current', { baseLayer: up.layer.root })).toEqual([up.layer.root])
        })

        it('honors a temporary current layer', function() {
          makeLayers(2)
          up.layer.root.asCurrent(() => expect(up.layer.getAll('current')).toEqual([up.layer.root]))
        })
      })

      describe('for an options object with { layer } property', function() {
        it('allows to pass the layer value as a { layer } option instead of a first argument', function() {
          makeLayers(3)
          expect(up.layer.getAll({ layer: up.layer.get(1) })).toEqual([up.layer.get(1)])
        })
      })

      describe('for multiple space-separated layer names', function() {

        it("returns an array of the matching layers", function() {
          makeLayers(3)
          expect(up.layer.getAll('parent root')).toEqual([up.layer.get(1), up.layer.root])
        })

        it('omits layers that do not exist', function() {
          expect(up.layer.getAll('parent root')).toEqual([up.layer.root])
        })
      })

      describe('for multiple comma-separated layer names', function() {

        it("returns an array of the matching layers", function() {
          makeLayers(3)
          expect(up.layer.getAll('parent, root')).toEqual([up.layer.get(1), up.layer.root])
        })

        it('omits layers that do not exist', function() {
          expect(up.layer.getAll('parent, root')).toEqual([up.layer.root])
        })
      })

      if (up.migrate.loaded) {
        describe('for multiple or-separated layer names', function() {

          it("returns an array of the matching layers", function() {
            makeLayers(3)
            expect(up.layer.getAll('parent or root')).toEqual([up.layer.get(1), up.layer.root])
          })

          it('omits layers that do not exist', function() {
            expect(up.layer.getAll('parent or root')).toEqual([up.layer.root])
          })
        })
      }

      describe('for an options object without { layer } property', function() {

        it('behaves like "any" and returns a reversed list of all layers', function() {
          makeLayers(3)
          expect(up.layer.getAll('any')).toEqual([up.layer.get(2), up.layer.get(1), up.layer.get(0)])
        })

        it('behaves like "any" and returns the current layer first so that is preferred for element lookups', function() {
          makeLayers(3)
          up.layer.get(1).asCurrent(() => expect(up.layer.getAll('any')).toEqual([up.layer.get(1), up.layer.get(2), up.layer.get(0)]))
        })
      })

      describe('{ baseLayer } option', function() {

        it('allows to change the current layer for the purpose of the lookup', function() {
          makeLayers(3)
          expect(up.layer.getAll('parent', { baseLayer: up.layer.get(1) })).toEqual([up.layer.get(0)])
        })

        it('looks up the { baseLayer } option if it is a string, using the actual current layer as the base for that second lookup', function() {
          makeLayers(3)
          expect(up.layer.getAll('parent', { baseLayer: 'front' })).toEqual([up.layer.get(1)])
        })
      })
    })

    describe('up.layer.ask()', function() {

      it('opens a new overlay and returns a promise that fulfills when that overlay is accepted', async function() {
        up.motion.config.enabled = false

        const promise = up.layer.ask({ content: 'Would you like to accept?' })

        await wait()

        expect(up.layer.isOverlay()).toBe(true)
        expect(up.layer.current).toHaveText(`
          Would you like to accept?
        `)

        await expectAsync(promise).toBePending()

        up.layer.accept('acceptance value')

        await expectAsync(promise).toBeResolvedTo('acceptance value')
      })

      it('opens a new overlay and returns a promise that rejects when that overlay is dismissed', async function() {
        up.motion.config.enabled = false

        const promise = up.layer.ask({ content: 'Would you like to accept?' })

        await wait()

        expect(up.layer.isOverlay()).toBe(true)
        expect(up.layer.current).toHaveText(`
          Would you like to accept?
        `)

        await expectAsync(promise).toBePending()

        up.layer.dismiss('dismissal value')

        await expectAsync(promise).toBeRejectedWith('dismissal value')
      })

      it("calls an { onAccepted } callback when the overlay is accepted", async function() {
        up.motion.config.enabled = false
        const onAccepted = jasmine.createSpy('onAccepted callback')

        const promise = up.layer.ask({ content: 'Would you like to accept?', onAccepted })
        await wait()

        up.layer.accept('acceptance value')

        await expectAsync(promise).toBeResolvedTo('acceptance value')
        expect(onAccepted).toHaveBeenCalledWith(jasmine.objectContaining({ type: 'up:layer:accepted', value: 'acceptance value' }))
      })

      it("calls an { onDismissed } callback when the overlay is dismissed", async function() {
        up.motion.config.enabled = false
        const onDismissed = jasmine.createSpy('onDismissed callback')

        const promise = up.layer.ask({ content: 'Would you like to accept?', onDismissed })
        await wait()

        up.layer.dismiss('dismissal value')

        await expectAsync(promise).toBeRejectedWith('dismissal value')
        expect(onDismissed).toHaveBeenCalledWith(jasmine.objectContaining({ type: 'up:layer:dismissed', value: 'dismissal value' }))
      })

      it('opens an empty overlay when called without options', async function() {
        up.motion.config.enabled = false

        const promise = up.layer.ask()
        await wait()

        expect(up.layer.isOverlay()).toBe(true)
        await expectAsync(promise).toBePending()

        up.layer.accept('acceptance value')

        await expectAsync(promise).toBeResolvedTo('acceptance value')
      })
    })

    describe('up.layer.current', function() {

      it('returns the front layer', async function() {
        expect(up.layer.current).toBe(up.layer.root)

        await up.layer.open()
        expect(up.layer.count).toBe(2)
        expect(up.layer.current).toBe(up.layer.get(1))
      })

      it('may be temporarily changed for the duration of a callback using up.Layer.asCurrent(fn)', function() {
        makeLayers(2)
        expect(up.layer.current).toBe(up.layer.get(1))

        up.layer.root.asCurrent(() => expect(up.layer.current).toBe(up.layer.get(0)))

        expect(up.layer.current).toBe(up.layer.get(1))
      })
    })

    describe('up.internal.normalizeLayerOptions()', function() {

      describe('snapshotting the current layer', function() {

        it('saves the current layer instance to { baseLayer }', function() {
          const options = {}
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ baseLayer: up.layer.current }))
        })

        it('does not override an existing { baseLayer } option', function() {
          makeLayers(3)

          const options = { baseLayer: up.layer.get(1) }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ baseLayer: up.layer.get(1) }))
        })

        it('resolves a given { baseLayer } string to an up.Layer object', function() {
          const options = { baseLayer: 'root' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ baseLayer: up.layer.root }))
        })

        it("saves the origin's layer to { baseLayer } when clicking on a link with [up-layer] attribute in a background layer (bugfix)", function() {
          const origin = fixture('a[up-layer=new][href="/foo"]', { text: 'link in background' })
          up.layer.open({ content: 'overlay content' })
          expect(up.layer.isOverlay()).toBe(true)

          const options = { origin }

          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ baseLayer: up.layer.root }))
        })
      })


      describe('for a { layer } string', function() {
        it('does not resolve the { layer } string, since that might resolve to multiple laters layer', function() {
          const options = { layer: 'any' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: 'any' }))
        })
      })

      describe('for an mode passed as the { layer: "new $MODE" } shorthand option', function() {

        it('transfers the mode to the { mode } option and sets { layer: "new" }', function() {
          const options = { layer: 'new cover' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: 'new', mode: 'cover' }))
        })

        it('does not change { layer: "root" }', function() {
          const options = { layer: 'root' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: 'root' }))
        })
      })

      if (up.migrate.loaded) {
        describe('for an mode passed as the legacy { flavor } option', function() {
          it('transfers the mode to the { mode } option', function() {
            const options = { flavor: 'cover' }
            up.internal.normalizeLayerOptions(options)
            expect(options).toEqual(jasmine.objectContaining({ layer: 'new', mode: 'cover' }))
          })
        })

        describe('for a renamed option like { closable } (which is now { dismissible })', function() {
          it('renames the option and names the layer options in the warning', function() {
            const warnSpy = up.migrate.warn.mock()
            const options = { layer: 'new', closable: false }
            up.internal.normalizeLayerOptions(options)
            expect(options).toEqual(jasmine.objectContaining({ dismissible: false }))
            expect(options).not.toHaveKey('closable')
            expect(warnSpy).toHaveBeenCalledWith(jasmine.anything(), 'closable', 'dismissible', 'layer options')
          })

          it('names the origin in the warning', function() {
            const warnSpy = up.migrate.warn.mock()
            const origin = fixture('a#origin[href="/path"]')
            const options = { layer: 'new', origin, closable: false }
            up.internal.normalizeLayerOptions(options)
            expect(up.internal.sprintf(...warnSpy.calls.argsFor(0))).toBe('Property { closable } has been renamed to { dismissible } (found in layer options for <a id="origin" href="/path">)')
          })
        })

        for (let removedLayer of ['modal', 'popup']) {
          describe(`for the removed { layer: '${removedLayer}' } option`, function() {
            it("sets { layer: 'overlay' }", function() {
              const warnSpy = up.migrate.warn.mock()
              const options = { layer: removedLayer }
              up.internal.normalizeLayerOptions(options)
              expect(options).toEqual(jasmine.objectContaining({ layer: 'overlay' }))
              expect(warnSpy).toHaveBeenCalledWith(jasmine.stringContaining("Did you mean { layer: 'overlay' }?"))
            })
          })
        }

        for (let removedOption of ['width', 'maxWidth', 'height', 'sticky', 'template']) {
          describe(`for the removed { ${removedOption} } option`, function() {
            it('prints a warning', function() {
              const warnSpy = up.migrate.warn.mock()
              up.internal.normalizeLayerOptions({ layer: 'new', [removedOption]: 'value' })
              expect(warnSpy).toHaveBeenCalledWith(jasmine.stringContaining(`{ ${removedOption} } has been removed`))
            })
          })
        }

        describe('for the legacy { layer: "page" } option', function() {
          it('sets { layer: "root" }', function() {
            const options = { layer: 'page' }
            up.internal.normalizeLayerOptions(options)
            expect(options).toEqual(jasmine.objectContaining({ layer: 'root' }))
          })
        })

        describe('when only { mode } is passed, but no { layer }', function() {
          it('sets { layer: "new" }', function() {
            const options = { mode: 'drawer' }
            up.internal.normalizeLayerOptions(options)
            expect(options).toEqual(jasmine.objectContaining({ layer: 'new', mode: 'drawer' }))
          })
        })
      }

      describe('for { layer: "new" }', function() {

        it('sets a default mode from up.layer.config.mode', function() {
          up.layer.config.mode = 'popup'
          const options = { layer: 'new' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: 'new', mode: 'popup' }))
        })

        it('does not change an existing { mode } option', function() {
          up.layer.config.mode = 'popup'
          const options = { layer: 'new', mode: 'cover' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: 'new', mode: 'cover' }))
        })
      })

      describe('for { layer: "swap" }', function() {
        it('sets { baseLayer } to the current parent layer and set { layer: "new" }', function() {
          makeLayers(3)

          const options = { layer: 'swap' }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ baseLayer: up.layer.get(1), layer: 'new' }))
        })
      })

      describe('for an element passed as { target }', function() {
        it("sets { layer } to that element's layer object", function() {
          makeLayers(3)

          const options = { target: up.layer.get(1).element }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: up.layer.get(1) }))
        })
      })

      describe('for an element passed as { origin }', function() {

        it("sets { layer: 'origin' }", function() {
          makeLayers(3)

          const options = { origin: up.layer.get(1).element }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ origin: up.layer.get(1).element, layer: 'origin' }))
        })

        it('does not change an existing { layer } option', function() {
          makeLayers(2)

          const options = { layer: 'root', origin: up.layer.get(1).element }
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ origin: up.layer.get(1).element, layer: 'root' }))
        })
      })

      describe('if no layer-related option is given', function() {
        it('sets { layer: "current" }', function() {
          const options = {}
          up.internal.normalizeLayerOptions(options)
          expect(options).toEqual(jasmine.objectContaining({ layer: 'current' }))
        })
      })
    })

    describe('up.layer.config.overlayParentSelectors', function() {

      it('appends a new overlay to the element matching the first selector that matches, regardless of document order', async function() {
        const [second, first] = htmlFixtureList(`
          <div class="second"></div>
          <div class="first"></div>
        `)
        up.layer.config.overlayParentSelectors = ['.first', '.second', 'body']

        const overlay = await up.layer.open({ mode: 'modal', content: 'overlay content', animation: false })

        expect(overlay.element.parentElement).toBe(first)
        expect(second.children.length).toBe(0)
      })

      it('skips a selector without a match', async function() {
        const [container] = htmlFixtureList('<div class="container"></div>')
        up.layer.config.overlayParentSelectors = ['.missing', '.container', 'body']

        const overlay = await up.layer.open({ mode: 'modal', content: 'overlay content', animation: false })

        expect(overlay.element.parentElement).toBe(container)
      })
    })
  })

  describe('HTML', function() {

    describe('up:layer:location:changed event', function() {

      beforeEach(function() {
        up.history.config.enabled = true
      })

      afterEach(async function() {
        // This suite makes heavy use of pushState API, which sometimes causes the browser to stop
        // accepting new history entries.
        //
        // Wait a little after each spec, in addition to the throttling in protect_jasmine_runner.js.
        await wait(50)
      })

      // For changes by rendering, see the specs for up.render() with { history } option.

      describe('when scripts call window.history.pushState()', function() {

        it('emits the event on the root layer', async function() {
          history.replaceState({}, '', '/path1')
          await wait()
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.pushState({}, '', '/path2')
          await wait()

          expect(location.href).toMatchURL('/path2')
          expect(up.layer.current.location).toMatchURL('/path2')

          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path1',
            location: '/path2',
            layer: up.layer.root,
          })
        })

        it('emits the event on an overlay with history', async function() {
          await up.layer.open({ content: 'overlay text', history: true, location: '/path1' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(true)
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.pushState({}, '', '/path2')
          await wait()

          expect(location.href).toMatchURL('/path2')
          expect(up.layer.current.location).toMatchURL('/path2')
          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path1',
            location: '/path2',
            layer: up.layer.get(1),
          })
        })

        it('does not emit the event if the URL did not change', async function() {
          await up.layer.open({ content: 'overlay text', history: true, location: '/path1' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(true)
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.pushState({}, '', '/path1')
          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(up.layer.current.location).toMatchURL('/path1')
        })

        it('does not emit the event on an overlay without history', async function() {
          history.replaceState({}, '', '/root-path')
          await wait()
          expect(location.href).toMatchURL('/root-path')

          await up.layer.open({ content: 'overlay text', history: false, location: '/hidden-overlay-location' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(false)
          expect(location.href).toMatchURL('/root-path')
          expect(up.layer.current.location).toMatchURL('/hidden-overlay-location')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.pushState({}, '', '/path1')
          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/hidden-overlay-location')
        })

      })

      describe('when scripts call window.history.replaceState()', function() {

        it('emits the event on the root layer', async function() {
          history.replaceState({}, '', '/path1')
          await wait()
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.replaceState({}, '', '/path2')
          await wait()

          expect(location.href).toMatchURL('/path2')
          expect(up.layer.current.location).toMatchURL('/path2')

          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path1',
            location: '/path2',
            layer: up.layer.root,
          })
        })

        it('emits the event on an overlay with history', async function() {
          await up.layer.open({ content: 'overlay text', history: true, location: '/path1' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(true)
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.replaceState({}, '', '/path2')
          await wait()

          expect(location.href).toMatchURL('/path2')
          expect(up.layer.current.location).toMatchURL('/path2')
          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path1',
            location: '/path2',
            layer: up.layer.get(1),
          })
        })

        it('does not emit the event if the URL did not change', async function() {
          await up.layer.open({ content: 'overlay text', history: true, location: '/path1' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(true)
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.replaceState({}, '', '/path1')
          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(up.layer.current.location).toMatchURL('/path1')
        })

        it('does not emit the event on an overlay without history', async function() {
          history.replaceState({}, '', '/root-path')
          await wait()
          expect(location.href).toMatchURL('/root-path')

          await up.layer.open({ content: 'overlay text', history: false, location: '/hidden-overlay-location' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(false)
          expect(location.href).toMatchURL('/root-path')
          expect(up.layer.current.location).toMatchURL('/hidden-overlay-location')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.replaceState({}, '', '/path1')
          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/hidden-overlay-location')
        })

      })

      describe('when scripts set location.hash', function() {

        it('emits the event on the root layer', async function() {
          history.replaceState({}, '', '/path#hash1')
          await wait()
          expect(location.href).toMatchURL('/path#hash1')
          expect(up.layer.current.location).toMatchURL('/path#hash1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          location.hash = '#hash2'
          await wait()

          expect(location.href).toMatchURL('/path#hash2')
          expect(up.layer.current.location).toMatchURL('/path#hash2')

          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path#hash1',
            location: '/path#hash2',
            layer: up.layer.root,
          })
        })

        it('emits the event on an overlay with history', async function() {
          await up.layer.open({ content: 'overlay text', history: true, location: '/path#hash1' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(true)
          expect(location.href).toMatchURL('/path#hash1')
          expect(up.layer.current.location).toMatchURL('/path#hash1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          location.hash = '#hash2'
          await wait()

          expect(location.href).toMatchURL('/path#hash2')
          expect(up.layer.current.location).toMatchURL('/path#hash2')
          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path#hash1',
            location: '/path#hash2',
            layer: up.layer.get(1),
          })
        })

        it('does not emit the event if the URL did not change', async function() {
          await up.layer.open({ content: 'overlay text', history: true, location: '/path#hash1' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(true)
          expect(location.href).toMatchURL('/path#hash1')
          expect(up.layer.current.location).toMatchURL('/path#hash1')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          location.hash = '#hash1'
          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(up.layer.current.location).toMatchURL('/path#hash1')
        })

        it('does not emit the event on an overlay without history', async function() {
          history.replaceState({}, '', '/path#hash1')
          await wait()
          expect(location.href).toMatchURL('/path#hash1')

          await up.layer.open({ content: 'overlay text', history: false, location: '/hidden-overlay-location' })
          expect(up.layer.current).toBeOverlay()
          expect(up.layer.current.history).toBe(false)
          expect(location.href).toMatchURL('/path#hash1')
          expect(up.layer.current.location).toMatchURL('/hidden-overlay-location')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          location.hash = '#hash2'
          await wait()

          expect(listener).not.toHaveBeenCalled()
          expect(location.href).toMatchURL('/path#hash2')
          expect(up.layer.current.location).toMatchURL('/hidden-overlay-location')
        })

      })

      describe('when the user goes back in history', function() {

        it('emits the event on the root layer', async function() {
          history.replaceState({}, '', '/path1')
          await wait()

          history.pushState({}, '', '/path2')
          await wait()

          expect(location.href).toMatchURL('/path2')
          expect(up.layer.current.location).toMatchURL('/path2')

          const listener = jasmine.createSpy('event listener')
          up.on('up:layer:location:changed', listener)

          history.back()
          await wait(100)

          expect(location.href).toMatchURL('/path1')
          expect(up.layer.current.location).toMatchURL('/path1')

          expect(listener.calls.count()).toBe(1)
          expect(listener.calls.argsFor(0)[0]).toBeEvent('up:layer:location:changed', {
            previousLocation: '/path2',
            location: '/path1',
            layer: up.layer.root,
          })
        })

      })

    })


    describe('[up-layer=new]', function() {

      it('opens a new overlay loaded from the given [href]', async function() {
        const link = fixture('a[href="/overlay-path"][up-target=".target"][up-layer="new"]')

        Trigger.clickSequence(link)

        await wait()

        expect(jasmine.Ajax.requests.count()).toEqual(1)
        jasmine.respondWithSelector('.target', { text: 'overlay text' })

        await wait()

        expect(up.layer.count).toBe(2)
        expect(up.layer.isOverlay()).toBe(true)
        expect(up.layer.current).toHaveText('overlay text')
      })

      it('opens a new overlay with content from the given [up-content]', async function() {
        const link = fixture('a[up-target=".target"][up-layer="new"][up-content="overlay text"]')

        Trigger.clickSequence(link)

        await wait()

        expect(up.layer.count).toBe(2)
        expect(up.layer.isOverlay()).toBe(true)
        expect(up.layer.current).toHaveText('overlay text')
      })

      it("does not fail when, with a popup overlay open, user clicks on a preloaded, popup-opening link in the background layer (bugfix)", async function() {
        up.link.config.preloadDelay = 10
        const oneLink = helloFixture('a[up-target=".target"][up-layer="new popup"][href="/one"][up-preload]', { text: 'open one' })
        const twoLink = helloFixture('a[up-target=".target"][up-layer="new popup"][href="/two"][up-preload]', { text: 'open two' })

        Trigger.hoverSequence(oneLink)

        await wait(30)

        Trigger.click(oneLink)

        await wait(30)

        expect(jasmine.Ajax.requests.count()).toBe(1)

        jasmine.respondWithSelector('.target', { text: 'content one' })

        await wait()

        expect(up.layer.isOverlay()).toBe(true)
        expect(up.layer.current).toHaveText('content one')

        Trigger.hoverSequence(twoLink)

        await wait(30)

        expect(jasmine.Ajax.requests.count()).toBe(2)
        Trigger.click(twoLink)

        jasmine.respondWithSelector('.target', { text: 'content two' })

        await wait()

        expect(up.layer.isOverlay()).toBe(true)
        expect(up.layer.current).toHaveText('content two')
      })

      describe('close callbacks', function() {

        beforeEach(function() {
          window.closeCallbackSpy = jasmine.createSpy('close callback spy')
        })

        afterEach(function() {
          delete window.closeCallbackSpy
        })

        async function openOverlay(attrs) {
          const [link] = htmlFixtureList(`
            <a up-layer="new" up-target=".target" up-content="overlay text" ${attrs}>open</a>
          `)
          Trigger.clickSequence(link)
          await wait()
          expect(up.layer.isOverlay()).toBe(true)
          return [link, up.layer.current]
        }

        describe('[up-on-accept]', function() {

          it('runs the callback before the overlay is accepted, with event, value, layer and this in scope', async function() {
            const [link, overlay] = await openOverlay(`up-on-accept="nonce-specs-nonce closeCallbackSpy(this, event, value, layer, up.layer.isOverlay())"`)

            overlay.accept('acceptance value')

            expect(window.closeCallbackSpy).toHaveBeenCalledWith(link, jasmine.anything(), 'acceptance value', overlay, true)
            expect(window.closeCallbackSpy.calls.mostRecent().args[1]).toBeEvent('up:layer:accept', { value: 'acceptance value' })
            expect(up.layer.isRoot()).toBe(true)
          })

          it('keeps the overlay open when the callback calls event.preventDefault()', async function() {
            const [_link, overlay] = await openOverlay(`up-on-accept="nonce-specs-nonce event.preventDefault()"`)

            expect(() => overlay.accept('acceptance value')).toThrowError(up.Aborted)

            expect(overlay).toBeAlive()
            expect(up.layer.current).toBe(overlay)
          })

        })

        describe('[up-on-dismiss]', function() {

          it('runs the callback before the overlay is dismissed, with event, value, layer and this in scope', async function() {
            const [link, overlay] = await openOverlay(`up-on-dismiss="nonce-specs-nonce closeCallbackSpy(this, event, value, layer, up.layer.isOverlay())"`)

            overlay.dismiss('dismissal value')

            expect(window.closeCallbackSpy).toHaveBeenCalledWith(link, jasmine.anything(), 'dismissal value', overlay, true)
            expect(window.closeCallbackSpy.calls.mostRecent().args[1]).toBeEvent('up:layer:dismiss', { value: 'dismissal value' })
            expect(up.layer.isRoot()).toBe(true)
          })

          it('keeps the overlay open when the callback calls event.preventDefault()', async function() {
            const [_link, overlay] = await openOverlay(`up-on-dismiss="nonce-specs-nonce event.preventDefault()"`)

            expect(() => overlay.dismiss('dismissal value')).toThrowError(up.Aborted)

            expect(overlay).toBeAlive()
            expect(up.layer.current).toBe(overlay)
          })

          it('keeps the overlay open when the user presses Escape', async function() {
            const [_link, overlay] = await openOverlay(`up-on-dismiss="nonce-specs-nonce event.preventDefault()"`)

            Trigger.escapeSequence(document.body)
            await wait()

            expect(overlay).toBeAlive()
            expect(up.layer.current).toBe(overlay)
          })

        })

        describe('[up-on-accepted]', function() {

          it('runs the callback after the overlay was accepted, with event, value, response, layer and this in scope', async function() {
            const [link, overlay] = await openOverlay(`up-accept-location="/users/$id" up-on-accepted="nonce-specs-nonce closeCallbackSpy(this, event, value, response, layer, up.layer.isOverlay())"`)

            const renderJob = up.navigate({ url: '/users/5', target: '.target' })
            await wait()

            jasmine.respondWithSelector('.target', { text: 'user 5' })
            await expectAsync(renderJob).toBeRejectedWith(jasmine.any(up.Aborted))

            expect(window.closeCallbackSpy).toHaveBeenCalledWith(link, jasmine.anything(), { id: 5, location: '/users/5' }, jasmine.any(up.Response), overlay, false)
            expect(window.closeCallbackSpy.calls.mostRecent().args[1]).toBeEvent('up:layer:accepted')
            expect(window.closeCallbackSpy.calls.mostRecent().args[3].text).toContain('user 5')
          })

        })

        describe('[up-on-dismissed]', function() {

          it('runs the callback after the overlay was dismissed, with the dismissal reason as value', async function() {
            const [link, overlay] = await openOverlay(`up-on-dismissed="nonce-specs-nonce closeCallbackSpy(this, event, value, layer, up.layer.isOverlay())"`)

            Trigger.escapeSequence(document.body)
            await wait()

            expect(window.closeCallbackSpy).toHaveBeenCalledWith(link, jasmine.anything(), ':key', overlay, false)
            expect(window.closeCallbackSpy.calls.mostRecent().args[1]).toBeEvent('up:layer:dismissed', { value: ':key' })
          })

        })

        describe('[up-on-accepted-reload]', function() {

          it('reloads the given selector in the parent layer after the overlay was accepted', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            const [_link, overlay] = await openOverlay(`up-on-accepted-reload=".list"`)

            overlay.accept()
            await wait()

            expect(jasmine.Ajax.requests.count()).toBe(1)
            expect(jasmine.lastRequest().url).toMatchURL('/list')
            expect(jasmine.lastRequest().requestHeaders['X-Up-Target']).toBe('.list')

            jasmine.respondWithSelector('.list', { text: 'new list' })
            await wait()

            expect('.list').toHaveText('new list')
          })

          it('does not reload when the overlay was dismissed', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            const [_link, overlay] = await openOverlay(`up-on-accepted-reload=".list"`)

            overlay.dismiss()
            await wait()

            expect(jasmine.Ajax.requests.count()).toBe(0)
          })

          it('runs an [up-on-accepted] callback first, then reloads', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            const [_link, overlay] = await openOverlay(`up-on-accepted="nonce-specs-nonce closeCallbackSpy()" up-on-accepted-reload=".list"`)
            const reloadSpy = up.reload.mock().and.returnValue(Promise.resolve(new up.RenderResult()))

            overlay.accept()
            await wait()

            expect(window.closeCallbackSpy).toHaveBeenCalled()
            expect(reloadSpy).toHaveBeenCalledWith('.list', jasmine.anything())
            expect(window.closeCallbackSpy).toHaveBeenCalledBefore(reloadSpy)
          })

          it('prefers a match in the region of the link that opened the overlay', async function() {
            const [_container1, _list1, _container2, link, _list2] = htmlFixtureList(`
              <div class="container">
                <div class="list" up-source="/list1">list 1</div>
              </div>
              <div class="container">
                <a up-layer="new" up-target=".target" up-content="overlay text" up-on-accepted-reload=".container .list">open</a>
                <div class="list" up-source="/list2">list 2</div>
              </div>
            `)
            Trigger.clickSequence(link)
            await wait()
            expect(up.layer.isOverlay()).toBe(true)

            up.layer.accept()
            await wait()

            expect(jasmine.Ajax.requests.count()).toBe(1)
            expect(jasmine.lastRequest().url).toMatchURL('/list2')
          })

          it('resolves :origin to the link that opened the overlay', async function() {
            const [_container1, _list1, container2, link, _list2] = htmlFixtureList(`
              <div class="container">
                <div class="list" up-source="/list1">list 1</div>
              </div>
              <div class="container" id="container2">
                <a id="opener" up-layer="new" up-target=".target" up-content="overlay text" up-on-accepted-reload=".container:has(:origin) .list">open</a>
                <div class="list" up-source="/list2">list 2</div>
              </div>
            `)
            Trigger.clickSequence(link)
            await wait()
            expect(up.layer.isOverlay()).toBe(true)

            up.layer.accept()
            await wait()

            expect(jasmine.Ajax.requests.count()).toBe(1)
            expect(jasmine.lastRequest().url).toMatchURL('/list2')
          })

          it('parses [up-on-accepted-reload] on a form that opens an overlay', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            const [_form, button] = htmlFixtureList(`
              <form action="/path" up-submit up-layer="new" up-target=".target" up-on-accepted-reload=".list">
                <button type="submit">submit</button>
              </form>
            `)

            Trigger.clickSequence(button)
            await wait()

            jasmine.respondWithSelector('.target', { text: 'overlay text' })
            await wait()

            expect(up.layer.isOverlay()).toBe(true)
            up.layer.accept()
            await wait()

            expect(jasmine.lastRequest().url).toMatchURL('/list')
          })

        })

        describe('[up-on-dismissed-reload]', function() {

          it('reloads the given selector in the parent layer after the overlay was dismissed', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            await openOverlay(`up-on-dismissed-reload=".list"`)

            Trigger.escapeSequence(document.body)
            await wait()

            expect(up.layer.isRoot()).toBe(true)
            expect(jasmine.Ajax.requests.count()).toBe(1)
            expect(jasmine.lastRequest().url).toMatchURL('/list')

            jasmine.respondWithSelector('.list', { text: 'new list' })
            await wait()

            expect('.list').toHaveText('new list')
          })

          it('does not reload when the overlay was accepted', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            const [_link, overlay] = await openOverlay(`up-on-dismissed-reload=".list"`)

            overlay.accept()
            await wait()

            expect(jasmine.Ajax.requests.count()).toBe(0)
          })

          it('runs an [up-on-dismissed] callback first, then reloads', async function() {
            htmlFixtureList('<div class="list" up-source="/list">old list</div>')
            const [_link, overlay] = await openOverlay(`up-on-dismissed="nonce-specs-nonce closeCallbackSpy()" up-on-dismissed-reload=".list"`)
            const reloadSpy = up.reload.mock().and.returnValue(Promise.resolve(new up.RenderResult()))

            overlay.dismiss()
            await wait()

            expect(reloadSpy).toHaveBeenCalledWith('.list', jasmine.anything())
            expect(window.closeCallbackSpy).toHaveBeenCalledBefore(reloadSpy)
          })

        })

        it('parses [up-on-dismiss] on a form that opens an overlay', async function() {
          const [_form, button] = htmlFixtureList(`
            <form action="/path" up-submit up-layer="new" up-target=".target" up-on-dismiss="nonce-specs-nonce closeCallbackSpy(value)">
              <button type="submit">submit</button>
            </form>
          `)

          Trigger.clickSequence(button)
          await wait()

          jasmine.respondWithSelector('.target', { text: 'overlay text' })
          await wait()

          expect(up.layer.isOverlay()).toBe(true)
          up.layer.dismiss('dismissal value')

          expect(window.closeCallbackSpy).toHaveBeenCalledWith('dismissal value')
        })

      })

      describe('[up-accept-fragment]', function() {

        it('ignores an empty value when the overlay opens and updates', async function() {
          const [link] = htmlFixtureList('<a href="/overlay" up-layer="new" up-target="#content" up-accept-fragment="">label</a>')

          Trigger.clickSequence(link)
          await wait()
          jasmine.respondWithSelector('#content', { text: 'overlay text' })
          await wait()

          expect(up.layer.isOverlay()).toBe(true)
          expect(up.layer.current).toHaveText('overlay text')

          await up.render({ fragment: '<div id="content">updated text</div>' })

          expect(up.layer.isOverlay()).toBe(true)
          expect(up.layer.current).toHaveText('updated text')
        })

      })

      describe('[up-dismiss-fragment]', function() {

        it('ignores an empty value when the overlay opens and updates', async function() {
          const [link] = htmlFixtureList('<a href="/overlay" up-layer="new" up-target="#content" up-dismiss-fragment="">label</a>')

          Trigger.clickSequence(link)
          await wait()
          jasmine.respondWithSelector('#content', { text: 'overlay text' })
          await wait()

          expect(up.layer.isOverlay()).toBe(true)
          expect(up.layer.current).toHaveText('overlay text')

          await up.render({ fragment: '<div id="content">updated text</div>' })

          expect(up.layer.isOverlay()).toBe(true)
          expect(up.layer.current).toHaveText('updated text')
        })

      })

      describe('history', function() {

        beforeEach(function() {
          up.history.config.enabled = true
        })

        it('opens a layer with visible history when the mode config has { history: true }', async function() {
          fixture('.target')
          up.layer.config.drawer.history = true
          const link = fixture('a[up-target=".target"][up-layer="new drawer"][href="/path5"]')

          Trigger.clickSequence(link)

          await wait()

          jasmine.respondWithSelector('.target')

          await wait()

          expect(up.layer.count).toBe(2)
          expect(up.layer.history).toBe(true)
          expect(up.history.location).toMatchURL('/path5')
        })

        it('opens a layer without visible history when the mode config has { history: false }', async function() {
          fixture('.target')
          up.layer.config.drawer.history = false
          const link = fixture('a[up-target=".target"][up-layer="new drawer"][href="/path6"]')

          Trigger.clickSequence(link)

          await wait()

          jasmine.respondWithSelector('.target')

          await wait()

          expect(up.layer.count).toBe(2)
          expect(up.layer.history).toBe(false)
          expect(up.history.location).toMatchURL(jasmine.locationBeforeExample)
        })

        it('lets the link override the mode config with an [up-history] attribute', async function() {
          fixture('.target')
          up.layer.config.drawer.history = true
          const link = fixture('a[up-target=".target"][up-layer="new drawer"][href="/path7"][up-history="false"]')

          Trigger.clickSequence(link)

          await wait()

          jasmine.respondWithSelector('.target')

          await wait()

          expect(up.layer.count).toBe(2)
          expect(up.layer.history).toBe(false)
          expect(up.history.location).toMatchURL(jasmine.locationBeforeExample)
        })
      })
    })

    describe('[up-accept]', function() {

      beforeEach(function() {
        up.motion.config.enabled = false
      })

      describe('on a link', function() {

        it('accepts an overlay when the link is clicked', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="#"]')
          link.setAttribute('up-accept', '')
          Trigger.clickSequence(link)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener).toHaveBeenCalled()
        })

        it('accepts with a null value if the attribute has no value', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)
          makeLayers(2)
          const link = up.layer.affix('a[href="#"][up-accept]')

          Trigger.clickSequence(link)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener.calls.mostRecent().args[0]).toBeEvent('up:layer:accept', { value: null })
        })

        it('accepts an overlay with the attribute value as JSON', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="#"]')
          link.setAttribute('up-accept', JSON.stringify({ foo: 'bar' }))
          Trigger.clickSequence(link)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener.calls.mostRecent().args[0]).toBeEvent('up:layer:accept', { value: { foo: 'bar' } })
        })

        it('allows unquoted property names and single-quotes in the acceptance value JSON', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="#"]')
          link.setAttribute('up-accept', "{ foo: 'bar' }")
          Trigger.clickSequence(link)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener.calls.mostRecent().args[0]).toBeEvent('up:layer:accept', { value: { foo: 'bar' } })
        })

        it('parses the acceptance value if the user clicks on a descendant of the [up-accept] element (bugfix)', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="#"]')
          link.setAttribute('up-accept', JSON.stringify({ foo: 'bar' }))
          const child = e.affix(link, 'span.child', { text: 'label' })
          Trigger.clickSequence(child)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener.calls.mostRecent().args[0]).toBeEvent('up:layer:accept', { value: { foo: 'bar' } })
        })

        it('prevents a link from being followed on an overlay', function() {
          const followListener = jasmine.createSpy('follow listener')
          up.on('up:link:follow', followListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="/foo"][up-follow]')
          link.setAttribute('up-accept', '')
          Trigger.clickSequence(link)

          expect(followListener).not.toHaveBeenCalled()
          expect(link).not.toHaveBeenDefaultFollowed()
        })

        it('follows a link on the root layer', function() {
          const followListener = jasmine.createSpy('follow listener')
          up.on('up:link:follow', followListener)

          const link = up.layer.affix('a[href="/foo"][up-follow]')
          link.setAttribute('up-accept', '')
          Trigger.clickSequence(link)

          expect(followListener).toHaveBeenCalled()
        })

        it('may be used on elements that are no links', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('span')
          link.setAttribute('up-accept', JSON.stringify({ foo: 'bar' }))
          Trigger.clickSequence(link)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener.calls.mostRecent().args[0]).toBeEvent('up:layer:accept', { value: { foo: 'bar' } })
        })

        it('allows to set attributes that control the closing animation', function() {
          const [root, overlay] = makeLayers(2)

          spyOn(overlay, 'accept')
          const link = up.layer.affix('a[href="#"]')
          link.setAttribute('up-accept', '')
          link.setAttribute('up-animation', 'move-to-right')
          link.setAttribute('up-duration', '654')
          link.setAttribute('up-easing', 'linear')
          Trigger.clickSequence(link)

          expect(overlay.accept).toHaveBeenCalledWith(undefined, jasmine.objectContaining({
            animation: 'move-to-right',
            duration: 654,
            easing: 'linear'
          }))
        })

        it('does not emit a global error when clicked and up:layer:accept is prevented', async function() {
          up.on('up:layer:accept', (event) => event.preventDefault())

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="#"][up-accept]')
          Trigger.clickSequence(link)

          await jasmine.spyOnGlobalErrorsAsync(async function(globalErrorSpy) {
            await wait()
            expect(up.layer.isOverlay()).toBe(true)
            expect(globalErrorSpy).not.toHaveBeenCalled()
          })
        })

        describe('with [up-confirm]', function() {

          allowGlobalErrors()

          it('shows a confirm message before accepting the overlay', function() {
            const [root, overlay] = makeLayers(2)
            const link = overlay.affix('a[up-accept][up-confirm="Are you sure?"]')
            const confirmSpy = up.internal.assertConfirmed.mock()

            Trigger.clickSequence(link)

            expect(confirmSpy).toHaveBeenCalledWith(jasmine.objectContaining({ confirm: 'Are you sure?' }))
            expect(overlay).not.toBeAlive()
          })

          it('does not accept the overlay or follow the link if the message is not confirmed', function() {
            const [root, overlay] = makeLayers(2)
            const confirmSpy = up.internal.assertConfirmed.mock().and.callFake(function(options) {
              if (options.confirm) {
                throw new up.Aborted('User aborted')
              }
            })

            const followListener = jasmine.createSpy('follow listener')
            up.on('up:link:follow', followListener)

            const link = overlay.affix('a[up-accept][up-follow][up-confirm="Are you sure?"]')

            Trigger.clickSequence(link)

            expect(confirmSpy).toHaveBeenCalled()
            expect(overlay).toBeAlive()
            expect(followListener).not.toHaveBeenCalled()
            expect(link).not.toHaveBeenDefaultFollowed()
          })

          it('accepts the overlay without a confirmation dialog when the attribute value is "false"', function() {
            const [root, overlay] = makeLayers(2)
            const link = overlay.affix('a[up-accept][up-confirm="false"]')
            spyOn(window, 'confirm')

            Trigger.clickSequence(link)

            expect(window.confirm).not.toHaveBeenCalled()
            expect(overlay).not.toBeAlive()
          })
        })
      })

      describe('on a form', function() {

        it('accepts the layer when the form is submitted', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          const [root, overlay] = makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const form = overlay.affix('form[up-accept]')
          const submitButton = e.affix(form, 'input[type=submit]')
          Trigger.clickSequence(submitButton)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener).toHaveBeenCalled()
        })

        it('does not accept the layer when the form element is clicked', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          const [root, overlay] = makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const form = overlay.affix('form[up-accept]', { text: 'form content' })
          Trigger.clickSequence(form)

          expect(up.layer.isOverlay()).toBe(true)
          expect(acceptListener).not.toHaveBeenCalled()
        })

        it('does not accept the layer when a form child is clicked', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          const [root, overlay] = makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const form = overlay.affix('form[up-accept]')
          const formChild = e.affix(form, 'div', { text: 'form content' })
          Trigger.clickSequence(formChild)

          expect(up.layer.isOverlay()).toBe(true)
          expect(acceptListener).not.toHaveBeenCalled()
        })

        it('includes the pressed submit button in the acceptance value', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          makeLayers(2)
          const [form] = htmlFixtureList(`
            <form up-accept>
              <input name="foo" value="foo-value">
              <button type="submit" name="commit" value="save">Save</button>
              <button type="submit" name="commit" value="publish">Publish</button>
            </form>
          `)
          up.layer.current.element.append(form)

          Trigger.clickSequence(form.querySelectorAll('button')[1])

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener.calls.mostRecent().args[0].value).toEqual(new up.Params([
            { name: 'foo', value: 'foo-value' },
            { name: 'commit', value: 'publish' },
          ]))
        })

        it('uses the form params as the acceptance value', function() {
          const acceptListener = jasmine.createSpy('accept listener')
          up.on('up:layer:accept', acceptListener)

          const [root, overlay] = makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const form = overlay.affix('form[up-accept]')
          const fooInput = e.affix(form, 'input[name=foo][value="foo-value"]')
          const barInput = e.affix(form, 'input[name=bar][value="bar-value"]')
          const submitButton = e.affix(form, 'input[type=submit]')
          Trigger.clickSequence(submitButton)

          expect(up.layer.isRoot()).toBe(true)
          expect(acceptListener).toHaveBeenCalled()
        })

        it('prevents the form from being submitted', function() {
          const submitListener = jasmine.createSpy('submit listener')
          up.on('up:form:submit', submitListener)

          const [root, overlay] = makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const form = overlay.affix('form[up-accept]')
          const submitButton = e.affix(form, 'input[type=submit]')
          Trigger.clickSequence(submitButton)

          expect(submitListener).not.toHaveBeenCalled()
          expect(form).not.toHaveBeenDefaultSubmitted()
        })

        it('submits a form on the root layer', function() {
          const submitListener = jasmine.createSpy('submit listener')
          up.on('up:form:submit', submitListener)

          const form = fixture('form[up-submit][up-accept]')
          const submitButton = e.affix(form, 'input[type=submit]')
          Trigger.clickSequence(submitButton)


          expect(submitListener).toHaveBeenCalled()
        })

        it('allows to set attributes that control the closing animation', function() {
          const [root, overlay] = makeLayers(2)

          spyOn(overlay, 'accept')

          const form = overlay.affix('form[up-accept]')
          form.setAttribute('up-accept', '')
          form.setAttribute('up-animation', 'move-to-right')
          form.setAttribute('up-duration', '654')
          const submitButton = e.affix(form, 'input[type=submit]')
          Trigger.clickSequence(submitButton)

          expect(overlay.accept).toHaveBeenCalledWith(
            jasmine.any(up.Params),
            jasmine.objectContaining({
              animation: 'move-to-right',
              duration: 654
            })
          )
        })

        it('does not emit a global error when submitted and up:layer:accept is prevented', async function() {
          up.on('up:layer:accept', (event) => event.preventDefault())

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const form = up.layer.affix('form[up-accept]')
          const submitButton = e.affix(form, 'input[type=submit]')
          Trigger.clickSequence(submitButton)

          await jasmine.spyOnGlobalErrorsAsync(async function(globalErrorSpy) {
            await wait()
            expect(up.layer.isOverlay()).toBe(true)
            expect(globalErrorSpy).not.toHaveBeenCalled()
          })
        })

        describe('with [up-confirm]', function() {

          allowGlobalErrors()

          it('shows a confirm message before accepting the overlay', function() {
            const [root, overlay] = makeLayers(2)
            const form = overlay.affix('form[up-accept][up-confirm="Are you sure?"]')
            const submitButton = e.affix(form, 'input[type=submit]')
            const confirmSpy = up.internal.assertConfirmed.mock()

            Trigger.clickSequence(submitButton)

            expect(confirmSpy).toHaveBeenCalledWith(jasmine.objectContaining({ confirm: 'Are you sure?' }))
            expect(overlay).not.toBeAlive()
          })

          it('does not accept the overlay or submit the form if the message is not confirmed', function() {
            const [root, overlay] = makeLayers(2)
            const confirmSpy = up.internal.assertConfirmed.mock().and.callFake(function(options) {
              if (options.confirm) {
                throw new up.Aborted('User aborted')
              }
            })

            const submitListener = jasmine.createSpy('submit listener')
            up.on('up:form:submit', submitListener)

            const form = overlay.affix('form[up-accept][up-confirm="Are you sure?"]')
            const submitButton = e.affix(form, 'input[type=submit]')

            Trigger.clickSequence(submitButton)

            expect(confirmSpy).toHaveBeenCalled()
            expect(overlay).toBeAlive()
            expect(submitListener).not.toHaveBeenCalled()
          })
        })

      })

    })

    describe('[up-dismiss]', function() {

      beforeEach(function() {
        up.motion.config.enabled = false
      })

      describe('on a link', function() {

        it('dismisses an overlay with the attribute value as JSON', function() {
          const dismissListener = jasmine.createSpy('dismiss listener')
          up.on('up:layer:dismiss', dismissListener)

          makeLayers(2)

          expect(up.layer.isOverlay()).toBe(true)
          const link = up.layer.affix('a[href="#"]')
          link.setAttribute('up-dismiss', JSON.stringify({ foo: 'bar' }))
          Trigger.clickSequence(link)

          expect(up.layer.isRoot()).toBe(true)
          expect(dismissListener.calls.mostRecent().args[0]).toBeEvent('up:layer:dismiss', { value: { foo: 'bar' } })
        })

      })

      describe('on a form', function() {

        it('dismisses the overlay, using the form params as the dismissal reason', function() {
          const dismissListener = jasmine.createSpy('dismiss listener')
          up.on('up:layer:dismiss', dismissListener)
          const [root, overlay] = makeLayers(2)

          const form = overlay.affix('form[up-dismiss]')
          form.innerHTML = `
            <input name="foo" value="foo-value">
            <input name="bar" value="bar-value">
            <input type="submit">
          `
          Trigger.clickSequence(form.querySelector('[type=submit]'))

          expect(up.layer.isRoot()).toBe(true)
          expect(dismissListener).toHaveBeenCalled()
          const value = dismissListener.calls.mostRecent().args[0].value
          expect(value).toEqual(jasmine.any(up.Params))
          expect(value).toMatchParams({ foo: 'foo-value', bar: 'bar-value' })
        })

      })
    })

    describe('[up-overlays]', function() {

      for (let mode of ['modal', 'drawer', 'cover', 'popup']) {
        it(`appends a new ${mode} overlay to the [up-overlays] element`, async function() {
          const [container, origin] = htmlFixtureList(`
            <div up-overlays></div>
            <a href="#">origin</a>
          `)

          const overlay = await up.layer.open({ mode, origin, content: 'overlay content', animation: false })

          expect(overlay.element.parentElement).toBe(container)
        })

        it(`appends a new ${mode} overlay to the <body> when there is no [up-overlays] element`, async function() {
          const [origin] = htmlFixtureList('<a href="#">origin</a>')

          const overlay = await up.layer.open({ mode, origin, content: 'overlay content', animation: false })

          expect(overlay.element.parentElement).toBe(document.body)
        })
      }

      it('ignores an [up-overlays] element within an open overlay', async function() {
        await up.layer.open({ mode: 'modal', content: '<div up-overlays></div>', animation: false })

        const overlay = await up.layer.open({ mode: 'modal', content: 'overlay content', animation: false })

        expect(overlay.element.parentElement).toBe(document.body)
      })

      it('moves an open overlay into the new [up-overlays] element when the <body> is swapped', async function() {
        htmlFixtureList('<div up-overlays></div>')
        const overlay = await up.layer.open({ mode: 'modal', content: 'overlay content', animation: false })

        // Need to pass { peel: false } since peeling would close the layer
        await up.render('body', { document: '<body><div id="new-container" up-overlays></div></body>', layer: 'root', peel: false })

        expect(overlay).toBeAlive()
        expect(overlay.element.parentElement).toBe(document.querySelector('#new-container'))
      })

      it('moves an open overlay into the <body> when the [up-overlays] element is removed', async function() {
        htmlFixtureList(`
          <div id="wrapper">
            <div up-overlays></div>
          </div>
        `)
        const overlay = await up.layer.open({ mode: 'modal', content: 'overlay content', animation: false })

        await up.render('#wrapper', { document: '<div id="wrapper"></div>', layer: 'root', peel: false })

        expect(overlay).toBeAlive()
        expect(overlay.element.parentElement).toBe(document.body)
      })
    })
  })

})
