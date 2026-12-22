const u = up.util
const e = up.element

// Groups examples for popups that the browser keeps at their origin with CSS anchor positioning.
// A browser without it skips them. Use describeFallback('canAnchorPositioning') for the JavaScript fallback.
function describeAnchored(examples) {
  describe('with CSS anchor positioning', function() {
    beforeEach(function() {
      if (!up.internal.canAnchorPositioning()) pending('This browser has no CSS anchor positioning')
    })
    examples()
  })
}

function expectAnchored(popup, anchored) {
  expect(popup.element.classList.contains('up-css-anchored')).toBe(anchored)
}

describe('OverlayWithViewport', function() {
  describe('preservation of overlays during fragment changes', function() {

    it('keeps the overlay in the DOM', async function() {
      await up.layer.open({ content: 'foo', animation: false })

      expect(up.layer.count).toBe(2)

      // Need to pass { peel: false } since peeling would close the layer
      up.render('body', { document: '<body>new body</body>', layer: 'root', peel: false })

      await wait()

      expect(up.layer.count).toBe(2)
      expect(up.layer.stack[1].element).toBeAttached()
      expect(up.layer.stack[1].element.parentElement).toBe(document.body)
    })

    it('does not call destructors', async function() {
      const destructor = jasmine.createSpy('destructor for <overlay-child>')
      up.compiler('overlay-child', (element) => destructor)

      await up.layer.open({ content: '<overlay-child></overlay-child>', animation: false })

      await wait()

      expect(up.layer.count).toBe(2)

      // Need to pass { peel: false } since peeling would close the layer
      up.render('body', { document: '<body>new body</body>', layer: 'root', peel: false })

      await wait()

      expect(up.layer.count).toBe(2)
      expect(destructor).not.toHaveBeenCalled()

      // Test that destructors *are* called when we close the overlay.
      up.layer.dismiss(null, { animation: false })

      await wait()

      expect(up.layer.count).toBe(1)
      expect(destructor).toHaveBeenCalled()
    })
  })
})

describe('ModalLayer', function() {

  describe('styles', function() {

    it('is as high as its content, plus padding', function() {
      up.layer.open({ mode: 'modal', content: '<div style="height: 300px"></div>' })
      expect(up.layer.isOverlay()).toBe(true)

      expect(document.querySelector('up-modal-content').offsetHeight).toBe(300)
      expect(document.querySelector('up-modal-box').offsetHeight).toBeAround(300, 60)
    }) // plus padding

    it('is centered within its viewport', function() {
      up.layer.open({ mode: 'modal', content: 'modal content' })
      expect(up.layer.isOverlay()).toBe(true)

      const box = document.querySelector('up-modal-box')
      const boxRect = box.getBoundingClientRect()
      const viewport = document.querySelector('up-modal-viewport')
      const viewportRect = viewport.getBoundingClientRect()

      expect(box.offsetWidth).toBeLessThan(viewport.clientWidth - 100)
      expect(boxRect.left).toBeAround((viewport.clientWidth - box.offsetWidth) * 0.5, 1)
    })

    describe('scrollbars while an overlay is open', function() {

      beforeEach(function() {
        up.motion.config.enabled = false

        if (!up.specUtil.rootHasReducedWidthFromScrollbar()) {
          // Delay skipping until beforeEach() so the stylesheet that controls the scroll bar is loaded
          pending("Skipping test on browser without visible scroll bars")
        }

        // Unset any overlay styles from the test runner.
        fixtureStyle(`
          body, html {
            overflow: unset;
          }
        `)
      })

      it("replaces a scrollbar on <body> with a new scrollbar on its viewport element", async function() {
        fixtureStyle(`
          body {
            overflow-y: scroll;
          }
        `)

        fixture('div', { style: { height: '10000px', 'background-color': 'yellow' } })

        expect(document.body).toHaveVerticalScrollbar()

        up.layer.open({ mode: 'modal', content: '<div style="height: 10000px"></div>' })
        expect(up.layer.isOverlay()).toBe(true)

        expect(document.querySelector('up-modal-viewport').offsetLeft).toBe(0)
        expect(document.querySelector('up-modal-viewport').offsetTop).toBe(0)
        expect(document.querySelector('up-modal-viewport').offsetWidth).toBe(window.innerWidth)
        expect(document.querySelector('up-modal-viewport').offsetHeight).toBe(window.innerHeight)

        expect(document.body).not.toHaveVerticalScrollbar()

        expect('up-modal-viewport').toHaveVerticalScrollbar()
        expect('up-modal-box').not.toHaveVerticalScrollbar()
        expect('up-modal-content').not.toHaveVerticalScrollbar()

        await up.layer.dismiss()

        expect(document.body).toHaveVerticalScrollbar()
      })

      it("replaces a scrollbar on <html> with a new scrollbar on its viewport element", async function() {
        fixtureStyle(`
          html {
            overflow-y: scroll;
          }
        `)

        fixture('div', { style: { height: '10000px' } })

        expect(document.documentElement).toHaveVerticalScrollbar()

        up.layer.open({ mode: 'modal', content: '<div style="height: 10000px"></div>' })
        expect(up.layer.isOverlay()).toBe(true)

        expect(document.querySelector('up-modal-viewport').offsetLeft).toBe(0)
        expect(document.querySelector('up-modal-viewport').offsetTop).toBe(0)

        expect(document.querySelector('up-modal-viewport').offsetWidth).toBe(window.innerWidth)
        expect(document.querySelector('up-modal-viewport').offsetHeight).toBe(window.innerHeight)

        expect(document.documentElement).not.toHaveVerticalScrollbar()
        expect('up-modal-viewport').toHaveVerticalScrollbar()
        expect('up-modal-box').not.toHaveVerticalScrollbar()
        expect('up-modal-content').not.toHaveVerticalScrollbar()

        await up.layer.dismiss()

        expect(document.documentElement).toHaveVerticalScrollbar()
      })

      // it("still hides the document scrollbar after <body> was swapped and the overlay was re-attached", async function() {
      //   fixtureStyle(`
      //     html {
      //       overflow-y: scroll;
      //     }
      //   `)
      //
      //   fixture('div', { style: { height: '10000px' } })
      //
      //   expect(document).toHaveVerticalScrollbar()
      //
      //   up.layer.open({ mode: 'modal', content: '<div style="height: 10000px"></div>' })
      //   expect(document).not.toHaveVerticalScrollbar()
      //   expect('up-modal-viewport').toHaveVerticalScrollbar()
      //
      //   await up.render({ target: 'body', document: '<body><div style="height: 10000px">new body</div></body>', peel: false, layer: 'root' })
      //
      //   expect(document.body.textContent).toEqual(jasmine.stringContaining('new body'))
      //   expect(document).not.toHaveVerticalScrollbar()
      //
      //   expect('up-modal').toBeAttached()
      //   expect('up-modal-viewport').toHaveVerticalScrollbar()
      //
      //   await up.layer.dismiss()
      //
      //   expect(up.layer.mode).toBe('root')
      //   expect('up-modal').not.toBeAttached()
      //   expect(document).not.toHaveVerticalScrollbar()
      // })

      it('allows sticky elements on the root layer to keep their "stuck" positions', async function() {
        let [_before, sticky, _after] = htmlFixtureList(`
          <div id="before" style="height: 10000px"></div>
          <div id="sticky" style="position: sticky; top: 100px; background-color: orange">sticky</div>
          <div id="after" style="height: 10000px"></div>
        `)

        // Check that the sticky element is stuck to its positioning parent
        document.scrollingElement.scrollTop = 16000
        expect(sticky.getBoundingClientRect().top).toBe(100)

        document.scrollingElement.scrollTop = 16050
        expect(sticky.getBoundingClientRect().top).toBe(100)

        expect(document).toHaveVerticalScrollbar()

        up.layer.open({ mode: 'modal', content: '<div style="height: 10000px"></div>' })
        expect(up.layer.isOverlay()).toBe(true)

        await wait(100)

        expect(document).not.toHaveVerticalScrollbar()
        expect('up-modal-viewport').toHaveVerticalScrollbar()

        // Sticky element is still stuck
        expect(sticky.getBoundingClientRect().top).toBe(100)
      })

      it("replaces a scrollbar on <html> with default overflow (bugfix for Firefox)", async function() {
        fixture('div', { style: { height: '10000px' } })

        expect(document.documentElement).toHaveVerticalScrollbar()

        up.layer.open({ mode: 'modal', content: '<div style="height: 10000px"></div>' })
        expect(up.layer.isOverlay()).toBe(true)

        await wait(100)

        expect(document.querySelector('up-modal-viewport').offsetLeft).toBe(0)
        expect(document.querySelector('up-modal-viewport').offsetTop).toBe(0)

        expect(document.querySelector('up-modal-viewport').offsetWidth).toBe(window.innerWidth)
        expect(document.querySelector('up-modal-viewport').offsetHeight).toBe(window.innerHeight)

        expect(document.documentElement).not.toHaveVerticalScrollbar()
        expect('up-modal-viewport').toHaveVerticalScrollbar()
        expect('up-modal-box').not.toHaveVerticalScrollbar()
        expect('up-modal-content').not.toHaveVerticalScrollbar()

        await up.layer.dismiss()

        expect(document.documentElement).toHaveVerticalScrollbar()
      })

      it("gives the body additional padding on the right so the hidden scrollbar won't enlarge the client area, causing a layout shift", async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        const unsetBodyStyle = up.internal.setStyleTemp(document.body, { 'padding-right': '40px' })

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(document).not.toHaveVerticalScrollbar()
        expect(document.body).toHaveComputedStyle({ 'padding-right': '65px' })

        up.layer.dismiss()

        await wait()

        return unsetBodyStyle()
      })

      it('does not change the body if the viewport root never had a scrollbar', async function() {
        const unsetScrollingElementStyle = up.internal.setStyleTemp(document.scrollingElement, { 'overflow-y': 'hidden' })
        const unsetBodyStyle = up.internal.setStyleTemp(document.body, { 'padding-right': '30px' })
        expect(document).not.toHaveVerticalScrollbar()

        up.layer.open({ modal: 'modal', content: '<div style="height: 10000px"></div>' })

        await wait()

        expect(up.layer.isOverlay()).toBe(true)
        expect(document.body).toHaveComputedStyle({ 'padding-right': '30px' })
        expect(document).not.toHaveVerticalScrollbar()
        expect('up-modal-viewport').toHaveVerticalScrollbar()

        unsetBodyStyle()
        unsetScrollingElementStyle()

        expect(document.querySelector('up-modal-viewport')).toHaveVerticalScrollbar()
      })

      it('shifts right-anchored elements to the left', async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        const anchored = fixture('div[up-anchored=right]', { style: { position: 'fixed', top: '0px', right: '70px' } })
        up.hello(anchored)

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(anchored).toHaveComputedStyle({ right: '95px' })

        up.layer.dismiss()

        await wait()

        expect(anchored).toHaveComputedStyle({ right: '70px' })
      })

      it('adjusts the { right } property of multiple right-anchored elements with varying { right } values', async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(20)
        const anchored1 = fixture('#one[up-anchored=right]', {
          style: {
            position: 'fixed',
            top: '0px',
            right: '33px'
          }
        })
        up.hello(anchored1)
        const anchored2 = fixture('#two[up-anchored=right]', {
          style: {
            position: 'fixed',
            top: '0px',
            right: '44px'
          }
        })
        up.hello(anchored2)

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(anchored1).toHaveComputedStyle({ right: '53px' })
        expect(anchored2).toHaveComputedStyle({ right: '64px' })

        up.layer.dismiss()

        await wait()

        expect(anchored1).toHaveComputedStyle({ right: '33px' })
        expect(anchored2).toHaveComputedStyle({ right: '44px' })
      })

      it('considers [up-fixed=top] elements as right-anchored', async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        const anchored = fixture('div[up-fixed=top]', { style: { position: 'fixed', top: '0px', right: '70px' } })
        up.hello(anchored)

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(anchored).toHaveComputedStyle({ right: '95px' })

        up.layer.dismiss()

        await wait()

        expect(anchored).toHaveComputedStyle({ right: '70px' })
      })

      it('consistently shifts and unshifts if multiple overlays are opened and closed concurrently', async function() {
        up.motion.config.enabled = true

        fixture('div', { style: { height: '10000px' } })
        expect(document).toHaveVerticalScrollbar()

        // Both return a promise that settles when the open or close animation has finished.
        const openModal = (duration) => new Promise((resolve) => up.layer.open({
          mode: 'modal',
          content: '<div style="height: 10000px"></div>',
          animation: 'fade-in',
          duration,
          onFinished: resolve,
        }))
        const dismissModal = (duration) => new Promise((resolve) => up.layer.dismiss(null, {
          animation: 'fade-out',
          duration,
          onFinished: resolve,
        }))

        // This overlay usually is still opening when we close it below, so it closes without an animation.
        // The assertions hold either way: we await its dismissal before asserting.
        openModal(300)
        expect(up.layer.count).toBe(2)
        expect(document).not.toHaveVerticalScrollbar()

        openModal(0)
        expect(up.layer.count).toBe(3)
        expect(document).not.toHaveVerticalScrollbar()

        // Wait until the front overlay has opened. Only then does it get a close animation.
        await openModal(100)
        expect(up.layer.count).toBe(4)
        expect(document).not.toHaveVerticalScrollbar()

        const slowBox = up.layer.front.getBoxElement()
        const slowDismissed = dismissModal(300)

        // Hold the close animation half-way, so its overlay stays in the DOM while we close the others.
        const slowCloseAnimation = await jasmine.seekAnimation(slowBox, 150)

        expect(up.layer.count).toBe(3)
        expect(document).not.toHaveVerticalScrollbar()

        await dismissModal(0)
        expect(up.layer.count).toBe(2)
        expect(document).not.toHaveVerticalScrollbar()

        await dismissModal(100)
        expect(up.layer.count).toBe(1)

        // The stack has no overlays left, but the overlay with the slow close animation still covers the page.
        // Its viewport has its own scrollbar, so the document must not show a second one.
        await expectAsync(slowDismissed).toBePending()
        expect(slowBox).toBeAttached()
        expect(document).not.toHaveVerticalScrollbar()

        // Only when the last overlay element has been removed, the document scrollbar is restored.
        slowCloseAnimation.play()
        await slowDismissed
        expect(slowBox).toBeDetached()
        expect(document).toHaveVerticalScrollbar()
      })

      it("shifts right-anchored elements only once if multiple nested overlays are opened", async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        const anchored = fixture('div[up-fixed=top]', { style: { position: 'fixed', top: '0px', right: '70px' } })
        up.hello(anchored)

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(up.layer.count).toBe(2)
        expect(anchored).toHaveComputedStyle({ right: '95px' })

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(up.layer.count).toBe(3)
        expect(anchored).toHaveComputedStyle({ right: '95px' })

        up.layer.dismiss()

        await wait()

        expect(up.layer.count).toBe(2)
        expect(anchored).toHaveComputedStyle({ right: '95px' })

        up.layer.dismiss()

        await wait()

        expect(up.layer.count).toBe(1)
        expect(anchored).toHaveComputedStyle({ right: '70px' })
      })

      it('shifts dynamically inserted right-anchored elements to the left', async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        up.layer.open({ mode: 'modal', content: 'modal content' })

        const anchored = fixture('div[up-anchored=right]', { style: { position: 'fixed', top: '0px', right: '70px' } })
        up.hello(anchored)
        expect(anchored).toHaveComputedStyle({ right: '95px' })

        up.layer.dismiss()

        await wait()

        expect(anchored).toHaveComputedStyle({ right: '70px' })
      })

      it('keeps the scroll position of the background layer', async function() {
        fixture('#high-element', { style: { 'background-color': 'yellow', 'height': '30000px' } })
        up.viewport.root.scrollTop = 4567

        expect(up.viewport.root).toHaveVerticalScrollbar()
        expect(up.viewport.root.scrollTop).toBe(4567)

        up.layer.open({ mode: 'modal', content: 'overlay content' })
        await wait()

        expect(up.viewport.root).not.toHaveVerticalScrollbar()
        expect(up.viewport.root.scrollTop).toBe(4567)
      })

      it('allows sticky elements in the background to keep their "stuck" positions', async function() {
        fixture('#high-element', {
          style: {
            'background-color': 'yellow',
            'height': '30000px'
          }
        })
        const sticky = up.element.createFromSelector('#sticky-element', {
          style: {
            'background-color': 'green',
            'height': '100px',
            'width': '200px',
            'position': 'sticky',
            'top': '0',
            'left': '0'
          }
        })
        document.body.prepend(sticky)
        registerFixture(sticky)

        up.viewport.root.scrollTop = 4567

        expect(up.viewport.root).toHaveVerticalScrollbar()
        expect(up.viewport.root.scrollTop).toBe(4567)
        expect(sticky.getBoundingClientRect()).toEqual(jasmine.objectContaining({
          left: 0,
          top: 0,
          width: 200,
          height: 100,
        }))

        up.layer.open({ mode: 'modal', content: 'overlay content' })
        await wait()

        expect(up.viewport.root).not.toHaveVerticalScrollbar()
        expect(up.viewport.root.scrollTop).toBe(4567)
        expect(sticky.getBoundingClientRect()).toEqual(jasmine.objectContaining({
          left: 0,
          top: 0,
          width: 200,
          height: 100,
        }))
      })

      it('does not leave inline custom properties after the overlay was closed', async function() {
        const rootScrollbarWidthSpy = up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        const anchored = fixture('div[up-anchored=right]', { style: { position: 'fixed', top: '0px', right: '70px' } })
        up.hello(anchored)

        up.layer.open({ mode: 'modal', content: 'modal content' })

        await wait()

        up.layer.dismiss()

        await wait()

        expect(document.documentElement.getAttribute('style')).not.toContain('--up')
        expect(document.body.getAttribute('style')).not.toContain('--up-')
        expect(anchored.getAttribute('style')).not.toContain('--up-')
      })
    })
  })
})

describe('DrawerLayer', function() {
  describe('styles', function() {

    it('is as high as the root viewport, regardless of content', function() {
      up.layer.open({ mode: 'drawer', content: '<div style="height: 1px"></div>' })
      expect(up.layer.isOverlay()).toBe(true)

      expect(document.querySelector('up-drawer-box').offsetHeight).toBe(window.innerHeight)
    })

    if (up.specUtil.rootHasReducedWidthFromScrollbar()) {
      it('adds scrollbars to its viewport', function() {
        fixture('div', { style: { height: '10000px' } })

        up.layer.open({ mode: 'drawer', content: '<div style="height: 10000px"></div>' })
        expect(up.layer.isOverlay()).toBe(true)

        expect(document.querySelector('html')).not.toHaveVerticalScrollbar()
        expect(document.querySelector('body')).not.toHaveVerticalScrollbar()
        expect(document.querySelector('up-drawer-viewport')).toHaveVerticalScrollbar()
        expect(document.querySelector('up-drawer-box')).not.toHaveVerticalScrollbar()
        expect(document.querySelector('up-drawer-content')).not.toHaveVerticalScrollbar()
      })
    }

    describe('positioning', function() {

      beforeEach(function() {
        return up.motion.config.enabled = false
      })

      it('hugs the left edge of the screen with { position: "left" }', function() {
        up.layer.open({ mode: 'drawer', content: 'drawer content', position: 'left' })
        expect(up.layer.isOverlay()).toBe(true)

        const boxRect = document.querySelector('up-drawer-box').getBoundingClientRect()
        expect(boxRect.left).toBe(0)
        expect(boxRect.top).toBe(0)
      })

      it('hugs the right edge of the screen with { position: "right" }', function() {
        up.layer.open({ mode: 'drawer', content: 'drawer content', position: 'right' })
        expect(up.layer.isOverlay()).toBe(true)

        const viewport = document.querySelector('up-drawer-viewport')
        const boxRect = document.querySelector('up-drawer-box').getBoundingClientRect()
        expect(boxRect.right).toBeAround(viewport.clientWidth, 1.0)
        expect(boxRect.top).toBe(0)
      })
    })
  })
})

describe('OverlayWithTether', function() {
  describe('preservation of overlays during fragment changes', function() {

    it('dismisses the overlay when its viewport has been removed', async function() {
      const viewport = fixture('.viewport', {
        style: {
          'width': '300px',
          'height': '200px',
          'overflow-y': 'scroll'
        }
      })
      const opener = e.affix(viewport, '.opener')
      up.layer.open({ origin: opener, mode: 'popup', animation: false })

      const onDismissed = jasmine.createSpy('onDismissed spy')
      up.on('up:layer:dismissed', onDismissed)
      await wait()

      expect(up.layer.count).toBe(2)

      up.destroy(viewport)
      await wait()

      expect(up.layer.count).toBe(1)
      expect(onDismissed).toHaveBeenCalled()
    })

    it('dismisses the overlay when its anchor has been removed', async function() {
      const opener = fixture('.opener')
      up.layer.open({ origin: opener, mode: 'popup', animation: false })

      const onDismissed = jasmine.createSpy('onDismissed spy')
      up.on('up:layer:dismissed', onDismissed)

      expect(up.layer.count).toBe(2)

      up.destroy(opener)
      await wait()

      expect(up.layer.count).toBe(1)
      expect(onDismissed).toHaveBeenCalled()
    })

    it('dismisses the overlay when its anchor has been removed, even if an up:layer:dismiss listener prevents it', async function() {
      const opener = fixture('.opener')
      up.layer.open({ origin: opener, mode: 'popup', animation: false })
      up.on('up:layer:dismiss', (event) => event.preventDefault())

      expect(up.layer.count).toBe(2)

      up.destroy(opener)
      await wait()

      expect(up.layer.count).toBe(1)
    })

    it('dismisses the overlay with a :detached value when its anchor has been removed', async function() {
      const [opener] = htmlFixtureList('<a href="#">opener</a>')
      const popup = await up.layer.open({ origin: opener, mode: 'popup', animation: false })
      const dismissedListener = jasmine.createSpy('up:layer:dismissed listener')
      up.on('up:layer:dismissed', (event) => dismissedListener(event.layer, event.value))

      up.destroy(opener)
      await wait()

      expect(dismissedListener).toHaveBeenCalledWith(popup, ':detached')
    })

    // Examples for both ways to position a popup. They check which way is active.
    function reattachExamples(anchored) {

      it('re-attaches the overlay to the new <body> when the <body> is swapped, but its anchor is kept', async function() {
        const [opener] = htmlFixtureList('<a href="#" id="opener" up-keep>opener</a>')
        const popup = await up.layer.open({ origin: opener, mode: 'popup', position: 'bottom', align: 'left', animation: false })
        expectAnchored(popup, anchored)

        // Need to pass { peel: false } since peeling would close the layer
        await up.render('body', { document: '<body><a href="#" id="opener" up-keep>opener</a></body>', layer: 'root', peel: false })

        expect(opener).toBeAttached()
        expect(popup).toBeAlive()
        expectAnchored(popup, anchored)
        expect(popup.element.parentElement).toBe(document.body)
        expect(popup.element.getBoundingClientRect().top).toBeAround(opener.getBoundingClientRect().bottom, 1)
        expect(popup.element.getBoundingClientRect().left).toBeAround(opener.getBoundingClientRect().left, 1)
      })

      it('re-attaches the overlay to a new [up-overlays] element when its parent is replaced, and keeps it at its anchor', async function() {
        const [_spacer, opener] = htmlFixtureList(`
          <div style="height: 50px"></div>
          <a href="#">opener</a>
          <div id="wrapper">
            <div up-overlays></div>
          </div>
        `)
        const popup = await up.layer.open({ origin: opener, mode: 'popup', position: 'bottom', align: 'left', animation: false })
        expect(popup.element.parentElement).toMatchSelector('[up-overlays]')
        expectAnchored(popup, anchored)

        await up.render('#wrapper', { document: '<div id="wrapper"><div id="new-container" up-overlays></div></div>', layer: 'root', peel: false })

        expect(popup).toBeAlive()
        expectAnchored(popup, anchored)
        expect(popup.element.parentElement).toBe(document.querySelector('#new-container'))
        expect(popup.element.getBoundingClientRect().top).toBeAround(opener.getBoundingClientRect().bottom, 1)
        expect(popup.element.getBoundingClientRect().left).toBeAround(opener.getBoundingClientRect().left, 1)
      })
    }

    describeAnchored(function() {

      reattachExamples(true)

      it('positions the popup with JavaScript when the browser cannot keep it at its anchor from the new parent', async function() {
        const [origin] = htmlFixtureList(`
          <a href="#" style="position: absolute; left: 30px; top: 70px">origin</a>
          <div id="wrapper"><div up-overlays></div></div>
        `)
        const popup = await up.layer.open({ origin, mode: 'popup', animation: false })
        expectAnchored(popup, true)

        // A transformed element around the popup prevents anchoring.
        await up.render('#wrapper', {
          document: '<div id="wrapper" style="transform: translateX(0)"><div id="new-container" up-overlays></div></div>',
          layer: 'root',
          peel: false
        })

        expect(popup).toBeAlive()
        expect(popup.element.parentElement).toBe(document.querySelector('#new-container'))
        expectAnchored(popup, false)
        expect(getComputedStyle(origin).anchorName).toBe('none')
        expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
      })
    })

    describeFallback('canAnchorPositioning', function() {
      reattachExamples(false)
    })

    it('does not call destructors within the overlay when the <body> is swapped, but its anchor is kept', async function() {
      const destructor = jasmine.createSpy('destructor for <overlay-child>')
      up.compiler('overlay-child', (_element) => destructor)
      const [opener] = htmlFixtureList('<a href="#" id="opener" up-keep>opener</a>')
      await up.layer.open({ origin: opener, mode: 'popup', content: '<overlay-child></overlay-child>', animation: false })

      // Need to pass { peel: false } since peeling would close the layer
      await up.render('body', { document: '<body><a href="#" id="opener" up-keep>opener</a></body>', layer: 'root', peel: false })

      expect(up.layer.count).toBe(2)
      expect(destructor).not.toHaveBeenCalled()

      // Test that destructors *are* called when we close the overlay.
      await up.layer.dismiss(null, { animation: false })

      expect(destructor).toHaveBeenCalled()
    })

    it('does not call destructors within the overlay when its [up-overlays] parent is replaced', async function() {
      const destructor = jasmine.createSpy('destructor for <overlay-child>')
      up.compiler('overlay-child', (_element) => destructor)
      const [opener] = htmlFixtureList(`
        <a href="#">opener</a>
        <div id="wrapper">
          <div up-overlays></div>
        </div>
      `)
      await up.layer.open({ origin: opener, mode: 'popup', content: '<overlay-child></overlay-child>', animation: false })

      await up.render('#wrapper', { document: '<div id="wrapper"><div up-overlays></div></div>', layer: 'root', peel: false })

      expect(up.layer.count).toBe(2)
      expect(destructor).not.toHaveBeenCalled()

      // Test that destructors *are* called when we close the overlay.
      await up.layer.dismiss(null, { animation: false })

      expect(destructor).toHaveBeenCalled()
    })

    it('keeps a popup opened from a modal in that modal when the <body> is swapped', async function() {
      const modal = await up.layer.open({ mode: 'modal', content: '<a href="#" id="opener">opener</a>', animation: false })
      const popup = await up.layer.open({ origin: modal.getFirstSwappableElement(), mode: 'popup', animation: false })

      // Need to pass { peel: false } since peeling would close the layers
      await up.render('body', { document: '<body>new body</body>', layer: 'root', peel: false })

      expect(modal).toBeAlive()
      expect(popup).toBeAlive()
      expect(popup.element.parentElement).toBe(modal.viewportElement)
    })

    describe('when the overlay was closed', function() {

      // A closed popup is no longer in the layer stack, but async code may still hold a reference and sync it.
      async function expectNoReattachment(popup) {
        expect(popup).not.toBeAlive()
        expect(popup.element).toBeDetached()

        popup.sync()
        up.destroy(fixture('.other'))
        await wait()

        expect(popup.element).toBeDetached()
        expect(document).not.toHaveSelector('up-popup')
      }

      it('does not re-attach the overlay after it was dismissed', async function() {
        const [opener] = htmlFixtureList('<a href="#">opener</a>')
        const popup = await up.layer.open({ origin: opener, mode: 'popup', animation: false })

        popup.dismiss(null, { animation: false })
        await wait()

        await expectNoReattachment(popup)
      })

      it('does not re-attach the overlay after it was peeled', async function() {
        const [opener] = htmlFixtureList('<a href="#">opener</a>')
        const popup = await up.layer.open({ origin: opener, mode: 'popup', animation: false })

        up.layer.root.peel({ animation: false })
        await wait()

        await expectNoReattachment(popup)
      })

      it('does not re-attach the overlay after the user clicked outside', async function() {
        const [opener, outside] = htmlFixtureList(`
          <a href="#">opener</a>
          <div>outside</div>
        `)
        up.motion.config.enabled = false
        const popup = await up.layer.open({ origin: opener, mode: 'popup' })

        Trigger.clickSequence(outside)
        await wait()

        await expectNoReattachment(popup)
      })
    })
  })
})

describe('PopupLayer', function() {

  it('has no dismiss button by default', async function() {
    const [opener] = htmlFixtureList('<a href="#">opener</a>')
    await up.layer.open({ mode: 'popup', origin: opener, content: 'popup content' })

    expect(up.layer.mode).toBe('popup')
    expect(up.layer.current.element).not.toHaveSelector('up-popup-dismiss')
  })

  it('can be dismissed by pressing Escape by default', async function() {
    const [opener] = htmlFixtureList('<a href="#">opener</a>')
    await up.layer.open({ mode: 'popup', origin: opener, content: 'popup content' })
    expect(up.layer.mode).toBe('popup')

    Trigger.escapeSequence(document.body)
    await wait()

    expect(up.layer.isRoot()).toBe(true)
  })

  it('can be dismissed by clicking outside by default', async function() {
    const [opener, outside] = htmlFixtureList(`
      <a href="#">opener</a>
      <div class="outside">outside</div>
    `)
    await up.layer.open({ mode: 'popup', origin: opener, content: 'popup content' })
    expect(up.layer.mode).toBe('popup')

    Trigger.clickSequence(outside)
    await wait()

    expect(up.layer.isRoot()).toBe(true)
  })

  it('does not trap focus by default', async function() {
    up.specUtil.assertTabFocused()
    const [opener, rootInput] = htmlFixtureList(`
      <a href="#">opener</a>
      <input type="text" name="email">
    `)
    await up.layer.open({ mode: 'popup', origin: opener, content: 'popup content' })
    expect(up.layer.current).toBeFocused()

    rootInput.focus()
    await wait()

    expect(up.layer.mode).toBe('popup')
    expect(rootInput).toBeFocused()
  })

  it('opens and closes with animations when { backdrop: true } is set, although a popup has no backdrop element (bugfix)', async function() {
    const [opener] = htmlFixtureList('<a href="#">opener</a>')

    const job = up.render({
      layer: 'new popup',
      origin: opener,
      fragment: '<div id="popup-content">popup content</div>',
      backdrop: true,
      openAnimation: 'fade-in',
      openDuration: 10,
      closeAnimation: 'fade-out',
      closeDuration: 10,
    })

    await expectAsync(job.finished).toBeResolved()
    const popup = up.layer.current
    expect(popup.mode).toBe('popup')
    expect(popup.element).toBeVisible()
    expect(document).not.toHaveSelector('up-popup-backdrop')

    popup.dismiss()
    await wait(80)

    expect(popup).not.toBeAlive()
    expect(document).not.toHaveSelector('up-popup')
  })

  it('is not clipped by an element with { overflow: hidden } around its origin', async function() {
    const [_clipper, origin] = htmlFixtureList(`
      <div up-viewport style="position: relative; height: 30px; overflow: hidden">
        <a href="#">origin</a>
      </div>
    `)

    const popup = await up.layer.open({ mode: 'popup', origin, content: '<div style="height: 200px">popup content</div>', animation: false })

    const popupRect = popup.element.getBoundingClientRect()
    const elementNearPopupBottom = document.elementFromPoint(popupRect.left + 10, popupRect.bottom - 10)
    expect(popup.element.contains(elementNearPopupBottom)).toBe(true)
  })

  for (let mode of ['modal', 'drawer', 'cover']) {
    it(`is appended to the viewport of a ${mode} it was opened from, and stacks above the ${mode}'s content`, async function() {
      const overlay = await up.layer.open({ mode, content: '<a href="#" id="origin">origin</a>', animation: false })
      const origin = overlay.getFirstSwappableElement()

      const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })

      expect(popup.element.parentElement).toBe(overlay.viewportElement)
      expect(getComputedStyle(popup.element).zIndex).toBe(getComputedStyle(overlay.element).zIndex)

      const popupRect = popup.element.getBoundingClientRect()
      const elementAtPopupCenter = document.elementFromPoint(popupRect.left + popupRect.width / 2, popupRect.top + popupRect.height / 2)
      expect(popup.element.contains(elementAtPopupCenter)).toBe(true)
    })
  }

  describe('when opened from another popup', function() {

    async function openNestedPopups(firstOrigin) {
      const firstPopup = await up.layer.open({ mode: 'popup', origin: firstOrigin, content: '<a href="#" id="second-origin">second origin</a><div style="height: 200px"></div>', animation: false })
      const secondOrigin = firstPopup.element.querySelector('#second-origin')
      // The second popup opens below the second origin, covering the lower part of the first popup.
      const secondPopup = await up.layer.open({ mode: 'popup', origin: secondOrigin, content: 'second popup', animation: false })
      return [firstPopup, secondPopup]
    }

    function expectSecondPopupAbove(firstPopup, secondPopup) {
      expect(secondPopup.element.previousElementSibling).toBe(firstPopup.element)

      const secondRect = secondPopup.element.getBoundingClientRect()
      expect(firstPopup.element.getBoundingClientRect().bottom).toBeGreaterThan(secondRect.top + 10)
      const elementInOverlap = document.elementFromPoint(secondRect.left + 5, secondRect.top + 5)
      expect(secondPopup.element.contains(elementInOverlap)).toBe(true)
    }

    it('is appended after the other popup, into the same element, when both were opened from the page', async function() {
      const [origin] = htmlFixtureList('<a href="#">origin</a>')

      const [firstPopup, secondPopup] = await openNestedPopups(origin)

      expect(firstPopup.element.parentElement).toBe(document.body)
      expectSecondPopupAbove(firstPopup, secondPopup)
    })

    it("is appended after the other popup, into the modal's viewport, when the other popup was opened from a modal", async function() {
      const modal = await up.layer.open({ mode: 'modal', content: '<a href="#" id="origin">origin</a>', animation: false })

      const [firstPopup, secondPopup] = await openNestedPopups(modal.element.querySelector('#origin'))

      expect(firstPopup.element.parentElement).toBe(modal.viewportElement)
      expectSecondPopupAbove(firstPopup, secondPopup)
    })
  })

  describe('positioning', function() {

    const setPopupMargin = function(margins) {
      const styleElement = fixture('style[nonce="specs-nonce"]')
      const { sheet } = styleElement
      for (let key in margins) {
        let value = margins[key]
        sheet.insertRule(`up-popup { margin-${key}: ${value}px }`, 0)
      }
    }

    const openPopup = function(popupOptions = {}) {
      // The popup fits on every side of the origin, so it never flips.
      const origin = fixture('.origin', {
        style: {
          'position': 'absolute',
          'left': '400px',
          'width': '50px',
          'top': '200px',
          'height': '20px',
          'background-color': 'red'
        }
      })

      popupOptions = up.internal.newOptions(popupOptions, { mode: 'popup', origin, content: 'popup content' })
      up.layer.open(popupOptions)

      const popup = up.layer.current
      expect(popup.isOverlay()).toBe(true)

      const popupRect = popup.element.getBoundingClientRect()
      const originRect = origin.getBoundingClientRect()

      return { origin, popup, popupRect, originRect }
    }

    // Examples for both ways to position a popup. They check which way is active.
    function examplesForEitherWay(anchored) {

      // Opens a popup like openPopup(), and checks which way positions it.
      const openCheckedPopup = function(popupOptions) {
        const result = openPopup(popupOptions)
        expectAnchored(result.popup, anchored)
        return result
      }

      it('follows its origin when a scrolling container around the origin scrolls', async function() {
        const [container, origin] = htmlFixtureList(`
          <div style="height: 100px; overflow-y: scroll">
            <a href="#">origin</a>
            <div style="height: 1000px"></div>
          </div>
        `)
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, anchored)
        const originTopBefore = origin.getBoundingClientRect().top
        const popupTopBefore = popup.element.getBoundingClientRect().top

        container.scrollTop = 30
        // Two frames give JavaScript positioning time to sync: the scroll event comes with the next frame,
        // which schedules a sync for the frame after that. A CSS-anchored popup follows without waiting.
        await jasmine.waitAnimationFrames(2)

        expect(origin.getBoundingClientRect().top).toBeAround(originTopBefore - 30, 1)
        expect(popup.element.getBoundingClientRect().top).toBeAround(popupTopBefore - 30, 1)
      })

      it('follows an origin in a fixed element when the page scrolls', async function() {
        const [_fixedBar, origin] = htmlFixtureList(`
          <div style="position: fixed; top: 10px; left: 10px">
            <a href="#">origin</a>
          </div>
          <div style="height: 3000px"></div>
        `)
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, anchored)
        const popupTopBefore = popup.element.getBoundingClientRect().top

        up.viewport.root.scrollTop = 100
        await jasmine.waitAnimationFrames(2)

        expect(up.viewport.root.scrollTop).toBe(100)
        expect(popup.element.getBoundingClientRect().top).toBeAround(popupTopBefore, 1)
      })

      it('keeps its width when its origin is near the right edge of the screen', async function() {
        const [origin] = htmlFixtureList('<a href="#" style="position: absolute; right: 10px; top: 50px">origin</a>')
        const popup = await up.layer.open({ mode: 'popup', origin, size: 'medium', content: 'popup content', animation: false })
        expectAnchored(popup, anchored)

        const popupRect = popup.element.getBoundingClientRect()
        expect(popupRect.width).toBe(300)
        expect(popupRect.left).toBeAround(origin.getBoundingClientRect().left, 1)
      })

      it('stays visible when its origin is scrolled out of view within an element around it', async function() {
        const [container, origin] = htmlFixtureList(`
          <div style="position: absolute; top: 300px; left: 0; height: 100px; overflow-y: scroll">
            <a href="#">origin</a>
            <div style="height: 1000px"></div>
          </div>
        `)
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, anchored)

        container.scrollTop = 60
        await jasmine.waitAnimationFrames(2)

        expect(origin.getBoundingClientRect().bottom).toBeLessThan(container.getBoundingClientRect().top)
        const popupRect = popup.element.getBoundingClientRect()
        expect(popupRect.top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        const elementInPopup = document.elementFromPoint(popupRect.left + 5, popupRect.top + 5)
        expect(popup.element.contains(elementInPopup)).toBe(true)
      })

      describe('when the popup does not fit between its origin and the screen edge', function() {

        // An origin near the bottom edge of the screen, with a popup too tall to fit below it.
        async function openTallPopupNearBottom(options = {}) {
          const [origin] = htmlFixtureList(`<a href="#" style="position: absolute; left: 30px; top: ${up.internal.rootHeight() - 100}px">origin</a>`)
          const popup = await up.layer.open({ mode: 'popup', origin, content: '<div style="height: 200px">popup content</div>', animation: false, ...options })
          expectAnchored(popup, anchored)
          return { origin, popup }
        }

        it('opens on the opposite side, and shows that side as its position', async function() {
          const { origin, popup } = await openTallPopupNearBottom({ position: 'bottom' })

          expect(popup.position).toBe('top')
          expect(popup.element).toHaveAttribute('position', 'top')
          expect(popup.element.getBoundingClientRect().bottom).toBeAround(origin.getBoundingClientRect().top, 1)
          expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
        })

        it('opens below the origin when a { position: "top" } does not fit above it', async function() {
          const [origin] = htmlFixtureList('<a href="#" style="position: absolute; left: 30px; top: 50px">origin</a>')
          const popup = await up.layer.open({ mode: 'popup', origin, position: 'top', content: '<div style="height: 200px">popup content</div>', animation: false })
          expectAnchored(popup, anchored)

          expect(popup.position).toBe('bottom')
          expect(popup.element).toHaveAttribute('position', 'bottom')
          expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
          expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
        })

        it('opens on the opposite side with the margins for that side', async function() {
          fixtureStyle('up-popup[position=bottom] { margin-top: 5px }')
          fixtureStyle('up-popup[position=top] { margin-bottom: 15px }')
          const { origin, popup } = await openTallPopupNearBottom({ position: 'bottom' })

          expect(popup.position).toBe('top')
          expect(popup.element.getBoundingClientRect().bottom).toBeAround(origin.getBoundingClientRect().top - 15, 1)
        })

        it('flips horizontally for a { position: "right" } near the right screen edge', async function() {
          const [origin] = htmlFixtureList('<a href="#" style="position: absolute; right: 50px; top: 50px">origin</a>')
          const popup = await up.layer.open({ mode: 'popup', origin, position: 'right', size: 'medium', content: 'popup content', animation: false })
          expectAnchored(popup, anchored)

          expect(popup.position).toBe('left')
          expect(popup.align).toBe('top')
          expect(popup.element.getBoundingClientRect().right).toBeAround(origin.getBoundingClientRect().left, 1)
          expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().top, 1)
        })

        it("flips with { flip: true }, like with the default 'auto' (from an [up-flip] attribute without a value)", async function() {
          const { popup } = await openTallPopupNearBottom({ position: 'bottom', flip: true })

          expect(popup.position).toBe('top')
        })

        it('keeps its side with { flip: false }', async function() {
          const { origin, popup } = await openTallPopupNearBottom({ position: 'bottom', flip: false })

          expect(popup.position).toBe('bottom')
          expect(popup.element).toHaveAttribute('position', 'bottom')
          expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        })

        it('keeps its side when up.layer.config.popup.flip is false', async function() {
          up.layer.config.popup.flip = false
          const { popup } = await openTallPopupNearBottom({ position: 'bottom' })

          expect(popup.position).toBe('bottom')
        })

        it('keeps its side when it does not fit on the opposite side either', async function() {
          const screenHeight = up.internal.rootHeight()
          const [origin] = htmlFixtureList(`<a href="#" style="position: absolute; left: 30px; top: ${screenHeight / 2}px">origin</a>`)
          const popup = await up.layer.open({ mode: 'popup', origin, position: 'bottom', content: `<div style="height: ${screenHeight}px">popup content</div>`, animation: false })
          expectAnchored(popup, anchored)

          expect(popup.position).toBe('bottom')
          expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        })

        it('keeps its side when its origin is below the screen', async function() {
          const [_spacer, origin] = htmlFixtureList(`
            <div style="height: 3000px"></div>
            <a href="#">origin</a>
            <div style="height: 3000px"></div>
          `)
          const popup = await up.layer.open({ mode: 'popup', origin, position: 'bottom', content: 'popup content', animation: false, scroll: false })
          expectAnchored(popup, anchored)

          expect(popup.position).toBe('bottom')
        })

        it('does not flip when the page scrolls after opening', async function() {
          const [_spacer, origin] = htmlFixtureList(`
            <div style="height: 100px"></div>
            <a href="#">origin</a>
            <div style="height: 3000px"></div>
          `)
          const popup = await up.layer.open({ mode: 'popup', origin, position: 'bottom', content: '<div style="height: 200px">popup content</div>', animation: false })
          expectAnchored(popup, anchored)
          expect(popup.position).toBe('bottom')

          // Now the popup has no room below the origin, but would fit above it.
          up.viewport.root.scrollTop = origin.getBoundingClientRect().bottom - (up.internal.rootHeight() - 100)
          await jasmine.waitAnimationFrames(2)

          expect(popup.position).toBe('bottom')
          expect(popup.element).toHaveAttribute('position', 'bottom')
          expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        })
      })

      describe('with { position: "right" } but no { align }', function() {
        it('is positioned to the right of the origin, with top edges aligned', function() {
          const { popup, popupRect, originRect } = openCheckedPopup({ position: 'right' })

          expect(popupRect.left).toBe(originRect.right)
          expect(popupRect.top).toBe(originRect.top)
          expect(popup.align).toBe('top')
        })
      })

      describe('with { position: "left" } but no { align }', function() {
        it('is positioned to the left of the origin, with top edges aligned', function() {
          const { popup, popupRect, originRect } = openCheckedPopup({ position: 'left' })

          expect(popupRect.right).toBe(originRect.left)
          expect(popupRect.top).toBe(originRect.top)
          expect(popup.align).toBe('top')
        })
      })

      describe('with { position: "top" } but no { align }', function() {
        it('is positioned above the origin, with left edges aligned', function() {
          const { popup, popupRect, originRect } = openCheckedPopup({ position: 'top' })

          expect(popupRect.bottom).toBe(originRect.top)
          expect(popupRect.left).toBe(originRect.left)
          expect(popup.align).toBe('left')
        })
      })

      it('uses a configured up.layer.config.popup.align for a top or bottom position', function() {
        up.layer.config.popup.align = 'right'
        const { popupRect, originRect } = openCheckedPopup({ position: 'bottom' })

        expect(popupRect.top).toBe(originRect.bottom)
        expect(popupRect.right).toBe(originRect.right)
      })

      it('throws an error for an { align } that does not fit the { position }', async function() {
        const [origin] = htmlFixtureList('<a href="#">opener</a>')
        const promise = up.layer.open({ mode: 'popup', origin, content: 'popup content', position: 'right', align: 'left' })

        await expectAsync(promise).toBeRejectedWith(jasmine.objectContaining({ message: jasmine.stringMatching(/Invalid tether constraints/) }))
      })

      describe('with { position: "bottom", align: "left" }', function() {

        it('is positioned below the origin and grows from the left origin edge to the right', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'bottom', align: 'left' })

          expect(popupRect.left).toBe(originRect.left)
          expect(popupRect.top).toBe(originRect.bottom)
        })

        it("is shifted by the popup's top and left margins", function() {
          setPopupMargin({ top: 10, left: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'bottom', align: 'left' })

          expect(popupRect.left).toBe(originRect.left + 20)
          expect(popupRect.top).toBe(originRect.bottom + 10)
        })
      })

      describe('with { position: "bottom", align: "right" }', function() {

        it('is positioned below the origin and grows from the right origin edge to the left', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'bottom', align: 'right' })

          expect(popupRect.left).toBe((originRect.left + originRect.width) - popupRect.width)
          expect(popupRect.top).toBe(originRect.bottom)
        })

        it("is shifted by the popup's top and right margins", function() {
          setPopupMargin({ top: 10, right: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'bottom', align: 'right' })

          expect(popupRect.left).toBe((originRect.left + originRect.width) - popupRect.width - 20)
          expect(popupRect.top).toBe(originRect.bottom + 10)
        })

        it('left-aligns text inside the popup (bugfix)', function() {
          const { popup } = openCheckedPopup({ position: 'bottom', align: 'right' })

          expect(getComputedStyle(popup.element).textAlign).toBe('left')
        })
      })

      describe('with { position: "bottom", align: "center"}', function() {
        it('is positioned below the origin and grows equally to the left and right', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'bottom', align: 'center' })

          expect(popupRect.left).toBe(originRect.left + (0.5 * (originRect.width - popupRect.width)))
          expect(popupRect.top).toBe(originRect.bottom)
        })

        it('centers its margin box, so unequal left and right margins shift the popup', function() {
          setPopupMargin({ left: 30, right: 10 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'bottom', align: 'center' })

          expect(popupRect.left).toBeAround(originRect.left + (0.5 * (originRect.width - popupRect.width)) + 10, 0.5)
          expect(popupRect.top).toBe(originRect.bottom)
        })
      })

      describe('with { position: "top", align: "left" }', function() {

        it('is positioned above the origin and grows from the left origin edge to the right', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'top', align: 'left' })

          expect(popupRect.left).toBe(originRect.left)
          expect(popupRect.bottom).toBe(originRect.top)
        })

        it("is shifted by the popup's bottom and left margins", function() {
          setPopupMargin({ bottom: 10, left: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'top', align: 'left' })

          expect(popupRect.left).toBe(originRect.left + 20)
          expect(popupRect.bottom).toBe(originRect.top - 10)
        })
      })

      describe('with { position: "top", align: "right" }', function() {

        it('is positioned above the origin and grows from the right origin edge to the left', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'top', align: 'right' })

          expect(popupRect.left).toBe((originRect.left + originRect.width) - popupRect.width)
          expect(popupRect.bottom).toBe(originRect.top)
        })

        it("is shifted by the popup's bottom and right margins", function() {
          setPopupMargin({ bottom: 10, right: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'top', align: 'right' })

          expect(popupRect.left).toBe((originRect.left + originRect.width) - popupRect.width - 20)
          expect(popupRect.bottom).toBe(originRect.top - 10)
        })
      })

      describe('with { position: "top", align: "center"}', function() {
        it('is positioned above the origin and grows equally to the left and right', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'top', align: 'center' })

          expect(popupRect.left).toBe(originRect.left + (0.5 * (originRect.width - popupRect.width)))
          expect(popupRect.bottom).toBe(originRect.top)
        })
      })


      describe('with { position: "right", align: "top" }', function() {

        it('is positioned to the right of the origin and grows from the top origin edge to the bottom', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'right', align: 'top' })

          expect(popupRect.left).toBe(originRect.right)
          expect(popupRect.top).toBe(originRect.top)
        })

        it("is shifted by the popup's top and left margins", function() {
          setPopupMargin({ top: 10, left: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'right', align: 'top' })

          expect(popupRect.left).toBe(originRect.right + 20)
          expect(popupRect.top).toBe(originRect.top + 10)
        })
      })

      describe('with { position: "right", align: "bottom" }', function() {

        it('is positioned to the right of the origin and grows from the bottom origin edge to the top', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'right', align: 'bottom' })

          expect(popupRect.left).toBe(originRect.right)
          expect(popupRect.bottom).toBe(originRect.bottom)
        })

        it("is shifted by the popup's bottom and left margins", function() {
          setPopupMargin({ bottom: 10, left: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'right', align: 'bottom' })

          expect(popupRect.left).toBe(originRect.right + 20)
          expect(popupRect.bottom).toBe(originRect.bottom - 10)
        })
      })

      describe('with { position: "right", align: "center"}', function() {
        it('is positioned to the right of the origin and grows equally to the top and bottom', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'right', align: 'center' })

          expect(popupRect.left).toBe(originRect.right)
          expect(popupRect.top).toBe(originRect.top + (0.5 * (originRect.height - popupRect.height)))
        })

        it('centers its margin box, so unequal top and bottom margins shift the popup', function() {
          setPopupMargin({ top: 30, bottom: 10 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'right', align: 'center' })

          expect(popupRect.left).toBe(originRect.right)
          expect(popupRect.top).toBeAround(originRect.top + (0.5 * (originRect.height - popupRect.height)) + 10, 0.5)
        })
      })


      describe('with { position: "left", align: "top" }', function() {

        it('is positioned to the left of the origin and grows from the top origin edge to the bottom', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'left', align: 'top' })

          expect(popupRect.right).toBe(originRect.left)
          expect(popupRect.top).toBe(originRect.top)
        })

        it("is shifted by the popup's top and right margins", function() {
          setPopupMargin({ top: 10, right: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'left', align: 'top' })

          expect(popupRect.right).toBe(originRect.left - 20)
          expect(popupRect.top).toBe(originRect.top + 10)
        })
      })

      describe('with { position: "left", align: "bottom" }', function() {

        it('is positioned to the left of the origin and grows from the bottom origin edge to the top', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'left', align: 'bottom' })

          expect(popupRect.right).toBe(originRect.left)
          expect(popupRect.bottom).toBe(originRect.bottom)
        })

        it("is shifted by the popup's bottom and right margins", function() {
          setPopupMargin({ bottom: 10, right: 20 })
          const { popupRect, originRect } = openCheckedPopup({ position: 'left', align: 'bottom' })

          expect(popupRect.right).toBe(originRect.left - 20)
          expect(popupRect.bottom).toBe(originRect.bottom - 10)
        })
      })

      describe('with { position: "left", align: "center"}', function() {
        it('is positioned to the left of the origin and grows equally to the top and bottom', function() {
          const { popupRect, originRect } = openCheckedPopup({ position: 'left', align: 'center' })

          expect(popupRect.right).toBe(originRect.left)
          expect(popupRect.top).toBe(originRect.top + (0.5 * (originRect.height - popupRect.height)))
        })
      })
    }

    describeAnchored(function() {

      examplesForEitherWay(true)

      it('never writes an inline position, left or top, also not while the page scrolls or the window resizes', async function() {
        const [origin] = htmlFixtureList(`
          <a href="#">origin</a>
          <div style="height: 3000px"></div>
        `)
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, true)
        expect(popup.element.style.position).toBe('')
        expect(popup.element.style.left).toBe('')
        expect(popup.element.style.top).toBe('')
        const setPropertySpy = spyOn(popup.element.style, 'setProperty').and.callThrough()

        up.viewport.root.scrollTop = 100
        up.emit(window, 'resize')
        up.layer.sync()
        await jasmine.waitAnimationFrames(2)

        expect(setPropertySpy).not.toHaveBeenCalled()
        expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
      })

      describe('when a popup opens from another popup', function() {

        // Opens a popup from an origin at the top of the page, and each next popup from a link in the
        // popup before. Returns each popup with its origin.
        async function openChain(length) {
          const [origin] = htmlFixtureList(`
            <a href="#">origin</a>
            <div style="height: 3000px"></div>
          `)
          const chain = []
          for (let i = 0; i < length; i++) {
            const popupOrigin = chain.at(-1)?.popup.element.querySelector('a') ?? origin
            const popup = await up.layer.open({ mode: 'popup', origin: popupOrigin, content: `<a href="#">origin in popup ${i}</a>`, animation: false })
            chain.push({ popup, origin: popupOrigin })
          }
          return chain
        }

        function expectAtOrigins(chain) {
          for (const { popup, origin } of chain) {
            expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
            expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
          }
        }

        it('positions both popups with JavaScript, without moving the first one', async function() {
          const [first] = await openChain(1)
          expectAnchored(first.popup, true)
          const firstRect = first.popup.element.getBoundingClientRect()

          const second = await up.layer.open({ mode: 'popup', origin: first.popup.element.querySelector('a'), content: 'second popup', animation: false })

          expectAnchored(first.popup, false)
          expectAnchored(second, false)
          expect(first.popup.element.getBoundingClientRect().top).toBeAround(firstRect.top, 0.5)
          expect(first.popup.element.getBoundingClientRect().left).toBeAround(firstRect.left, 0.5)
          expect(getComputedStyle(first.origin).anchorName).toBe('none')
        })

        it('keeps a flipped popup on its side when a popup opens from it', async function() {
          const [origin] = htmlFixtureList(`<a href="#" style="position: absolute; left: 30px; top: ${up.internal.rootHeight() - 40}px">origin</a>`)
          const first = await up.layer.open({ mode: 'popup', origin, content: '<a href="#">origin in popup</a><div style="height: 200px"></div>', animation: false })
          expect(first.position).toBe('top')
          expectAnchored(first, true)
          const firstRect = first.element.getBoundingClientRect()

          await up.layer.open({ mode: 'popup', origin: first.element.querySelector('a'), content: 'second popup', animation: false })

          expectAnchored(first, false)
          expect(first.element.getBoundingClientRect().top).toBeAround(firstRect.top, 0.5)
          expect(first.element.getBoundingClientRect().bottom).toBeAround(origin.getBoundingClientRect().top, 1)
        })

        // Chrome 145 and Safari 27 don't move a popup that the browser keeps at an origin in another such popup.
        it('keeps both popups at their origins after a scroll in the same task', async function() {
          const chain = await openChain(2)

          up.viewport.root.scrollTop = 100
          await jasmine.waitAnimationFrames(2)

          expect(up.viewport.root.scrollTop).toBe(100)
          expectAtOrigins(chain)
        })

        it('keeps both popups at their origins after a later scroll', async function() {
          const chain = await openChain(2)
          up.viewport.root.scrollTop = 50
          await jasmine.waitAnimationFrames(2)

          up.viewport.root.scrollTop = 150
          await jasmine.waitAnimationFrames(2)

          expectAtOrigins(chain)
        })

        it('keeps the first popup at its origin with JavaScript after the second popup closes', async function() {
          const [first] = await openChain(2)

          await up.layer.dismiss(null, { animation: false })
          up.viewport.root.scrollTop = 100
          await jasmine.waitAnimationFrames(2)

          expectAnchored(first.popup, false)
          expectAtOrigins([first])
        })

        it('keeps a chain of three popups at their origins after a scroll', async function() {
          const chain = await openChain(3)
          expect(chain.map(({ popup }) => popup.element.classList.contains('up-css-anchored'))).toEqual([false, false, false])

          up.viewport.root.scrollTop = 100
          await jasmine.waitAnimationFrames(2)

          expectAtOrigins(chain)
        })

        it('keeps the first popup anchored when a modal opens from it, and a popup from the modal', async function() {
          const [first] = await openChain(1)
          const modal = await up.layer.open({ mode: 'modal', origin: first.popup.element.querySelector('a'), content: '<a href="#" id="modal-origin">origin in modal</a>', animation: false })
          const popupFromModal = await up.layer.open({ mode: 'popup', origin: modal.element.querySelector('#modal-origin'), content: 'popup from modal', animation: false })

          expectAnchored(first.popup, true)
          expectAnchored(popupFromModal, true)
        })
      })

      it('follows its origin when JavaScript moves the origin, without a sync', async function() {
        const [origin] = htmlFixtureList('<a href="#" style="position: absolute; left: 30px; top: 70px">origin</a>')
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, true)

        origin.style.left = '130px'
        origin.style.top = '170px'

        expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
        expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
      })

      it("adds a unique name to the origin's anchor-name, and removes it when the popup closes", async function() {
        const [origin] = htmlFixtureList('<a href="#">origin</a>')
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, true)

        const anchorName = getComputedStyle(origin).anchorName
        expect(anchorName).toMatch(/^--up-anchor-\d+$/)
        expect(popup.element.style.getPropertyValue('--up-position-anchor')).toBe(anchorName)

        await up.layer.dismiss(null, { animation: false })

        expect(getComputedStyle(origin).anchorName).toBe('none')
        expect(origin.style.anchorName).toBe('')
      })

      it('keeps an anchor-name that the origin has from a stylesheet (leaving an inline copy of it, which changes nothing)', async function() {
        fixtureStyle('#origin { anchor-name: --app-anchor }')
        const [origin] = htmlFixtureList('<a href="#" id="origin">origin</a>')
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, true)

        expect(getComputedStyle(origin).anchorName).toMatch(/^--app-anchor, --up-anchor-\d+$/)

        await up.layer.dismiss(null, { animation: false })

        expect(getComputedStyle(origin).anchorName).toBe('--app-anchor')
        expect(origin.style.anchorName).toBe('--app-anchor')
      })

      it('keeps an inline anchor-name of the origin, and restores it when the popup closes', async function() {
        const [origin] = htmlFixtureList('<a href="#" style="anchor-name: --app-anchor">origin</a>')
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        expectAnchored(popup, true)

        expect(getComputedStyle(origin).anchorName).toMatch(/^--app-anchor, --up-anchor-\d+$/)

        await up.layer.dismiss(null, { animation: false })

        expect(origin.style.anchorName).toBe('--app-anchor')
      })

      it('keeps the new popup at the origin when it opens from the origin of a popup that is still closing', async function() {
        const [origin] = htmlFixtureList('<a href="#" style="position: absolute; left: 30px; top: 70px">origin</a>')
        const firstPopup = await up.layer.open({ mode: 'popup', origin, content: 'first popup', animation: false, closeAnimation: 'fade-out', closeDuration: 100 })
        expectAnchored(firstPopup, true)

        firstPopup.dismiss()
        const secondPopup = await up.layer.open({ mode: 'popup', origin, content: 'second popup', animation: false })
        expectAnchored(secondPopup, true)
        expect(firstPopup.element).toBeAttached()

        await wait(200)

        expect(firstPopup.element).toBeDetached()
        expect(getComputedStyle(origin).anchorName).toBe(secondPopup.element.style.getPropertyValue('--up-position-anchor'))
        origin.style.top = '170px'
        expect(secondPopup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
      })

      // Chrome also falls back for an origin in a fixed element after the popup, Firefox for an origin in a
      // transformed element. In both browsers, a transformed element around the popup prevents anchoring.
      it('positions the popup with JavaScript when the browser cannot keep it at its origin, like from a transformed container', async function() {
        const [origin] = htmlFixtureList(`
          <a href="#" style="position: absolute; left: 30px; top: 70px">origin</a>
          <div style="transform: translateX(0)">
            <div up-overlays></div>
          </div>
        `)
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })

        expectAnchored(popup, false)
        expect(getComputedStyle(origin).anchorName).toBe('none')
        expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
      })

      it('positions the popup with JavaScript when a stylesheet keeps the browser from positioning .up-css-anchored popups', async function() {
        fixtureStyle('up-popup.up-css-anchored { position: static !important }')
        const [origin] = htmlFixtureList('<a href="#" style="position: absolute; left: 30px; top: 70px">origin</a>')
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })

        expectAnchored(popup, false)
        expect(getComputedStyle(popup.element).position).toBe('absolute')
        expect(popup.element.getBoundingClientRect().top).toBeAround(origin.getBoundingClientRect().bottom, 1)
        expect(popup.element.getBoundingClientRect().left).toBeAround(origin.getBoundingClientRect().left, 1)
      })
    })

    describeFallback('canAnchorPositioning', function() {

      examplesForEitherWay(false)

      it('repositions when the window is resized', async function() {
        const { origin, popup } = openPopup()

        origin.style.left = '85px'
        expect(popup.element.style.left).not.toBe(origin.style.left)

        up.emit(window, 'resize')
        await jasmine.waitAnimationFrames(1)

        expect(popup.element.style.left).toBe(origin.style.left)
      })

      it('repositions only once when the window is resized multiple times within a frame', async function() {
        openPopup()
        const syncSpy = spyOn(up.internal.Tether.prototype, 'sync').and.callThrough()

        up.emit(window, 'resize')
        up.emit(window, 'resize')
        up.emit(window, 'resize')
        await jasmine.waitAnimationFrames(1)

        expect(syncSpy.calls.count()).toBe(1)
      })

      describe('when the popup already moves with its origin', function() {

        // Scrolling the page or an overlay's viewport moves the popup along with its origin.
        // We still sync, but must not write the same position again on every frame.
        // We spy on the write itself, since a browser may not report an unchanged value as a mutation.
        async function expectNoRewriteWhileScrolling(popup, origin, viewport) {
          const syncSpy = spyOn(up.internal.Tether.prototype, 'sync').and.callThrough()
          const setPropertySpy = spyOn(popup.element.style, 'setProperty').and.callThrough()
          const originTopBefore = origin.getBoundingClientRect().top
          const popupTopBefore = popup.element.getBoundingClientRect().top

          viewport.scrollTop = 100
          await jasmine.waitAnimationFrames(2)

          expect(syncSpy).toHaveBeenCalled()
          expect(origin.getBoundingClientRect().top).toBeAround(originTopBefore - 100, 1)
          expect(popup.element.getBoundingClientRect().top).toBeAround(popupTopBefore - 100, 1)
          expect(setPropertySpy).not.toHaveBeenCalled()
        }

        it('does not rewrite its position while the page scrolls', async function() {
          const [origin] = htmlFixtureList(`
            <a href="#">origin</a>
            <div style="height: 3000px"></div>
          `)
          const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })

          await expectNoRewriteWhileScrolling(popup, origin, up.viewport.root)
        })

        it('does not rewrite its position while the page scrolls, when its origin sits at fractional pixels', async function() {
          const [origin] = htmlFixtureList(`
            <a href="#" style="display: inline-block; margin: 7.71px 10.33px; width: 50.37px">origin</a>
            <div style="height: 3000px"></div>
          `)
          const popup = await up.layer.open({ mode: 'popup', origin, align: 'center', content: 'popup content', animation: false })

          await expectNoRewriteWhileScrolling(popup, origin, up.viewport.root)
        })

        it('does not rewrite its position while the viewport of the modal it was opened from scrolls', async function() {
          const modal = await up.layer.open({
            mode: 'modal',
            content: '<a href="#" id="origin">origin</a><div style="height: 3000px"></div>',
            animation: false,
          })
          const origin = modal.element.querySelector('#origin')
          const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })

          await expectNoRewriteWhileScrolling(popup, origin, modal.viewportElement)
        })
      })

      it('stops following its origin when it closes', async function() {
        const [container, origin] = htmlFixtureList(`
          <div style="height: 100px; overflow-y: scroll">
            <a href="#">origin</a>
            <div style="height: 1000px"></div>
          </div>
        `)
        const popup = await up.layer.open({ mode: 'popup', origin, content: 'popup content', animation: false })
        const syncSpy = spyOn(up.internal.Tether.prototype, 'sync').and.callThrough()

        await up.layer.dismiss(null, { animation: false })
        expect(popup).not.toBeAlive()

        container.scrollTop = 30
        up.emit(window, 'resize')
        await jasmine.waitAnimationFrames(2)

        expect(syncSpy).not.toHaveBeenCalled()
      })
    })
  })

  describe('when a parent layer is dismissed', function() {

    const humanClick = async function(element) {
      const box = element.getBoundingClientRect()
      const elementFromCoordinates = function() {
        element = document.elementFromPoint(box.x, box.y)
        element = element.closest('[up-dismiss]') || element
        return element
      }

      Trigger.focus(elementFromCoordinates())
      await wait()
      // A focus trap would have focused the popup, which would scroll the viewport.
      // This causes the click event to land on the wrong element.
      Trigger.click(elementFromCoordinates())
      return await wait()
    }

    it('also dismisses the popup', async function() {
      const modal = await up.layer.open({ mode: 'modal' })
      const opener = modal.affix('span')
      const popup = await up.layer.open({ mode: 'popup', origin: opener })

      await humanClick(modal.dismissElement)

      expect(popup).not.toBeAlive()
      expect(modal).not.toBeAlive()
    })

    it('also dismisses the popup when it is positioned below the fold (bugfix)', async function() {
      const modal = await up.layer.open({ mode: 'modal' })
      let opener = modal.affix('div', { style: { height: '20000px' } })
      opener = modal.affix('span', { text: 'opener' })
      const popup = await up.layer.open({ mode: 'popup', origin: opener })
      modal.viewportElement.scrollTop = 0

      await humanClick(modal.dismissElement)

      expect(popup).not.toBeAlive()
      expect(modal).not.toBeAlive()
    })
  })
})
