const u = up.util
const e = up.element
const $ = jQuery

describe('up.viewport', function() {

  describe('JavaScript', function() {

    describe('up.focus()', function() {
      describe('focus ring visibility', function() {

        const useMouse = function() {
          Trigger.clickSequence(document.body)
          expect(up.event.inputDevice).toBe('pointer')
        }

        const useKeyboard = function() {
          Trigger.keySequence(document.body, 'Enter')
          expect(up.event.inputDevice).toBe('key')
        }

        describe('with { focusVisible: true }', function() {
          describe('when using the mouse', function() {
            beforeEach(useMouse)
            beforeEach(up.specUtil.assertTabFocused)

            it('shows a focus ring for a non-field element', function() {
              const div = fixture('div', { text: 'text' })
              up.focus(div, { focusVisible: true, force: true })

              expect(div).toBeFocused()
              expect(div).toHaveOutline()
            })

            it('shows a focus ring when a non-field element is focused multiple times', async function() {
              const div = fixture('div', { text: 'text' })
              up.focus(div, { focusVisible: true, force: true })

              await wait()

              up.focus(div, { focusVisible: true, force: true })

              expect(div).toBeFocused()
              expect(div).toHaveOutline()
            })

            it('removes a focus ring when another element is focused afterwards', async function() {
              const div = fixture('div', { text: 'text' })
              const input = fixture('input[type=text][name=foo]')
              up.focus(div, { focusVisible: true, force: true })

              await wait()

              up.focus(input, { focusVisible: true, force: true })

              await wait()

              expect(input).toBeFocused()
              expect(div).not.toHaveOutline()
            })
          })
        })

        describe('with { focusVisible: false }', function() {
          describe('when using the keyboard', function() {
            beforeEach(useKeyboard)

            it('hides a focus ring for a field element', function() {
              const input = fixture('input[type=text]', { value: 'text' })
              up.focus(input, { focusVisible: false })

              expect(input).toBeFocused()
              expect(input).not.toHaveOutline()
            })
          })
        })

        describe('with { focusVisible: "auto" }', function() {

          describe('when using the mouse', function() {
            beforeEach(useMouse)

            it('hides a focus ring for a non-field element', function() {
              const div = fixture('div', { text: 'text' })
              up.focus(div, { focusVisible: 'auto', force: true })

              expect(div).toBeFocused()
              expect(div).not.toHaveOutline()
            })

            it('keeps hiding the focus ring when the user focuses another window and then returns to the app window', async function() {
              const div = fixture('div', { text: 'text' })
              up.focus(div, { focusVisible: 'auto', force: true })

              expect(div).toBeFocused()
              expect(div).not.toHaveOutline()

              // Simulate browser behavior when the user switches to another window and then returns to the app window.
              div.blur()
              await wait()
              div.focus({ focusVisible: true })

              expect(div).toBeFocused()
              expect(div).not.toHaveOutline()
            })

            it('shows a focus ring for a field element', function() {
              const input = fixture('input[type=text]', { value: 'text' })
              up.focus(input, { focusVisible: 'auto' })

              expect(input).toBeFocused()
              expect(input).toHaveOutline()
            })
          })

          describe('when using the keyboard', function() {
            beforeEach(useKeyboard)

            it('shows a focus ring for a non-field element', function() {
              const div = fixture('div', { text: 'text' })
              up.focus(div, { focusVisible: 'auto', force: true })

              expect(div).toBeFocused()
              expect(div).toHaveOutline()
            })
          })

          it('calls up.viewport.config.autoFocusVisible with the element and input device to decide visibility', function() {
            useMouse()
            const autoFocusVisible = jasmine.createSpy('autoFocusVisible').and.returnValue(true)
            up.viewport.config.autoFocusVisible = autoFocusVisible
            const [div] = htmlFixtureList('<div>text</div>')

            up.focus(div, { focusVisible: 'auto', force: true })

            expect(autoFocusVisible).toHaveBeenCalledWith({ element: div, inputDevice: 'pointer' })
            expect(div).toHaveClass('up-focus-visible')
          })
        })

        it('sets an .up-focus-visible class when using the keyboard', function() {
          useKeyboard()
          const [div] = htmlFixtureList('<div>text</div>')

          up.focus(div, { force: true })

          expect(div).toHaveClass('up-focus-visible')
          expect(div).not.toHaveClass('up-focus-hidden')
        })

        it('sets an .up-focus-hidden class when using the mouse', function() {
          useMouse()
          const [div] = htmlFixtureList('<div>text</div>')

          up.focus(div, { force: true })

          expect(div).toHaveClass('up-focus-hidden')
          expect(div).not.toHaveClass('up-focus-visible')
        })
      })

      it('reveals the focused element', async function() {
        const [viewport, _spacer, element] = htmlFixtureList(`
          <div up-viewport style="height: 100px; overflow-y: scroll">
            <div style="height: 500px"></div>
            <div tabindex="0" style="height: 50px">element</div>
          </div>
        `)
        expect(viewport.scrollTop).toBe(0)

        up.focus(element)
        await wait()

        expect(element).toBeFocused()
        // The element's bottom edge (500 + 50) aligns with the viewport's bottom edge (100)
        expect(viewport.scrollTop).toBe(450)
      })

      describe('with { preventScroll: true }', function() {
        it('does not scroll', async function() {
          const [viewport, _spacer, element] = htmlFixtureList(`
            <div up-viewport style="height: 100px; overflow-y: scroll">
              <div style="height: 500px"></div>
              <div tabindex="0" style="height: 50px">element</div>
            </div>
          `)

          up.focus(element, { preventScroll: true })
          await wait()

          expect(element).toBeFocused()
          expect(viewport.scrollTop).toBe(0)
        })
      })

      describe('with { force: true }', function() {

        it('sets [tabindex=-1] on an element that is not focusable by default', function() {
          const [div] = htmlFixtureList('<div>text</div>')

          up.focus(div, { force: true })

          expect(div).toHaveAttribute('tabindex', '-1')
          expect(div).toBeFocused()
        })

        it('does not set [tabindex] on an element that is focusable by default', function() {
          const [button] = htmlFixtureList('<button type="button">label</button>')

          up.focus(button, { force: true })

          expect(button).not.toHaveAttribute('tabindex')
          expect(button).toBeFocused()
        })
      })
    })

    describe('up.internal.focusedElementWithin()', function() {

      it('returns the focused element if it is contained by the given root', function() {
        const root = fixture('.root')
        const button = e.affix(root, 'button')
        button.focus()

        expect(up.internal.focusedElementWithin(root)).toBe(button)
      })

      it('returns undefined if the focused element is not contained by the given root', function() {
        const root = fixture('.root')
        const button = fixture('button')
        button.focus()

        expect(up.internal.focusedElementWithin(root)).toBeMissing()
      })

      it('returns undefined if no element is focused', function() {
        const root = fixture('.root')
        expect(up.internal.focusedElementWithin(root)).toBeMissing()
      })

      it('returns undefined if the given root is the <body>, but the focused element is an overlay', async function() {
        const overlay = await up.layer.open()
        const button = overlay.affix('button')
        button.focus()

        expect(up.internal.focusedElementWithin(document.body)).toBeMissing()
      })
    })

    describe('up.reveal()', function() {

      beforeEach(function() {
        up.viewport.config.revealSnap = 0
        up.viewport.config.revealMax = false
      })

      it("scrolls an overlay's viewport to reveal an element in a popup opened from that overlay", async function() {
        const modal = await up.layer.open({
          mode: 'modal',
          content: `
            <div style="height: 3000px"></div>
            <a href="#" id="origin">origin</a>
            <div style="height: 3000px"></div>
          `,
          animation: false,
        })
        const popup = await up.layer.open({ mode: 'popup', origin: modal.element.querySelector('#origin'), content: '<div id="popup-child">popup child</div>', animation: false })
        const modalViewport = modal.viewportElement
        modalViewport.scrollTop = 0
        const documentScrollTop = up.viewport.root.scrollTop

        up.reveal(popup.element.querySelector('#popup-child'))

        expect(modalViewport.scrollTop).toBeGreaterThan(2000)
        expect(up.viewport.root.scrollTop).toBe(documentScrollTop)
      })

      describe('when the viewport is the document', function() {

        beforeEach(function() {
          const $body = $('body')

          this.$elements = []
          this.$container = $('<div class="container">').prependTo($body)
          this.$container.css({ opacity: 0.2 }) // reduce flashing during test runs

          this.clientHeight = up.internal.rootHeight()

          const elementPlans = [
            { height: this.clientHeight, backgroundColor: 'yellow' }, // [0]
            { height: '50px',        backgroundColor: 'cyan'   }, // [1]
            { height: '5000px',      backgroundColor: 'orange' }  // [2]
          ]

          for (var elementPlan of elementPlans) {
            var $element = $('<div>').css(elementPlan)
            $element.appendTo(this.$container)
            this.$elements.push($element)
          }
        })

        afterEach(function() {
          this.$container.remove()
        })

        const $documentViewport = () => $(up.viewport.root)

        it('reveals the given element', async function() {
          up.reveal(this.$elements[0])
          await wait()

          // ---------------------
          // [0] 0 .......... ch-1
          // ---------------------
          // [1] ch+0 ...... ch+49
          // [2] ch+50 ... ch+5049
          expect($documentViewport().scrollTop()).toBe(0)

          up.reveal(this.$elements[1])
          await wait()

          // ---------------------
          // [0] 0 .......... ch-1
          // [1] ch+0 ...... ch+49
          // ---------------------
          // [2] ch+50 ... ch+5049
          expect($documentViewport().scrollTop()).toBe(50)

          up.reveal(this.$elements[2])
          await wait()

          // [0] 0 .......... ch-1
          // [1] ch+0 ...... ch+49
          // ---------------------
          // [2] ch+50 ... ch+5049
          // ---------------------
          expect($documentViewport().scrollTop()).toBe(this.clientHeight + 50)
        })

        it("includes the element's top margin in the revealed area", async function() {
          this.$elements[1].css({ 'margin-top': '20px' })
          up.reveal(this.$elements[1])
          await wait()

          expect($(document).scrollTop()).toBe(50 + 20)
        })

        it("includes the element's bottom margin in the revealed area", async function() {
          this.$elements[1].css({ 'margin-bottom': '20px' })
          up.reveal(this.$elements[2])
          await wait()

          expect($(document).scrollTop()).toBe(this.clientHeight + 50 + 20)
        })

        it('snaps to the top if the space above the future-visible area is smaller than the value of config.revealSnap', async function() {
          up.viewport.config.revealSnap = 30
          this.$elements[0].css({ height: '20px' })

          up.reveal(this.$elements[2])
          await wait()

          // [0] 0 ............ 19
          // [1] 20 ........... 69
          // ---------------------
          // [2] 70 ......... 5069
          // ---------------------
          expect($(document).scrollTop()).toBe(70)

          up.reveal(this.$elements[1])
          await wait()

          // ---------------------
          // [0] 0 ............ 19
          // [1] 20 ........... 69
          // ---------------------
          // [2] 70 ......... 5069
          expect($(document).scrollTop()).toBe(0)
        })

        it('does not snap to the top if it would un-reveal an element at the bottom edge of the screen (bugfix)', async function() {
          up.viewport.config.revealSnap = 100
          up.reveal(this.$elements[1])
          await wait()

          // ---------------------
          // [0] 0 .......... ch-1
          // [1] ch+0 ...... ch+49
          // ---------------------
          // [2] ch+50 ... ch+5049
          expect($(document).scrollTop()).toBe(50)
        })

        it('scrolls far enough so the element is not obstructed by an element fixed to the top', async function() {
          const $topNav = $fixture('[up-fixed=top]').css({
            position: 'fixed',
            top: '0',
            left: '0',
            right: '0',
            height: '100px'
          })

          up.reveal(this.$elements[0])
          await wait()

          // ---------------------
          // [F] 0 ............ 99
          // [0] 0 .......... ch-1
          // ---------------------
          // [1] ch+0 ...... ch+49
          // [2] ch+50 ... ch+5049
          expect($(document).scrollTop()).toBe(0) // would need to be -100

          up.reveal(this.$elements[1])
          await wait()

          // ---------------------
          // [F] 0 ............ 99
          // [0] 00000 ...... ch-1
          // [1] ch+0 ...... ch+49
          // ---------------------
          // [2] ch+50 ... ch+5049
          expect($(document).scrollTop()).toBe(50)

          up.reveal(this.$elements[2])
          await wait()

          // [0] 00000 ...... ch-1
          // [1] ch+0 ...... ch+49
          // ---------------------
          // [F] 0 ............ 99
          // [2] ch+50 ... ch+5049
          // ----------------
          expect($(document).scrollTop()).toBe((this.clientHeight + 50) - 100)

          up.reveal(this.$elements[1])
          await wait()

          // [0] 00000 ...... ch-1
          // ---------------------
          // [F] 0 ............ 99
          // [1] ch+0 ...... ch+49
          // [2] ch+50 ... ch+5049
          // ----------------
          expect($(document).scrollTop()).toBe((this.clientHeight + 50) - 100 - 50)
        })

        it('scrolls far enough so the element is not obstructed by an element fixed to the top with margin, padding, border and non-zero top properties', async function() {
          const $topNav = $fixture('[up-fixed=top]').css({
            position: 'fixed',
            top: '29px',
            margin: '16px',
            border: '7px solid rgba(0, 0, 0, 0.1)',
            padding: '5px',
            left: '0',
            right: '0',
            height: '100px'
          })

          up.reveal(this.$elements[2], { viewport: this.viewport })
          await wait()

          expect($(document).scrollTop()).toBe(
            (this.clientHeight + // scroll past @$elements[0]
              50) - // scroll past @$elements[1]
            100 - // obstruction height
            29 - // obstruction's top property
            (1 * 16) - // top margin (bottom margin is not a visual obstruction)
            (2 * 7) - // obstruction top and bottom borders
            (2 * 5) // obstruction top and bottom paddings
          )
        })

        it('scrolls far enough so the element is not obstructed by an element fixed to the bottom', async function() {
          const $bottomNav = $fixture('[up-fixed=bottom]').css({
            position: 'fixed',
            bottom: '0',
            left: '0',
            right: '0',
            height: '100px'
          })

          up.reveal(this.$elements[0])
          await wait()

          expect($(document).scrollTop()).toBe(0)

          up.reveal(this.$elements[1])
          await wait()

          expect($(document).scrollTop()).toBe(150)

          up.reveal(this.$elements[2])
          await wait()

          expect($(document).scrollTop()).toBe(this.clientHeight + 50)
        })

        it('scrolls far enough so the element is not obstructed by an element fixed to the bottom with margin, padding, border and non-zero bottom properties', async function() {
          const $bottomNav = $fixture('[up-fixed=bottom]').css({
            position: 'fixed',
            bottom: '29px',
            margin: '16px',
            border: '7px solid rgba(0, 0, 0, 0.2)',
            padding: '5px',
            left: '0',
            right: '0',
            height: '100px'
          })

          up.reveal(this.$elements[1])
          await wait()

          expect($(document).scrollTop()).toBe(
            50 + // height of elements[1]
            100 + // obstruction height
            29 + // obstruction's bottom property
            (1 * 16) + // bottom margin (top margin is not a visual obstruction)
            (2 * 7) + // obstruction top and bottom borders
            (2 * 5) // obstruction top and bottom paddings
          )
        })

        it('ignores a bottom-fixed obstruction that is not visible (bugfix)', async function() {
          const bottomNav = fixture('[up-fixed=bottom]', { style: {
              position: 'fixed',
              bottom: '0px',
              left: '0px',
              right: '0px',
              height: '100px',
              display: 'none'
            } })

          up.reveal(this.$elements[1])
          await wait()

          expect(document.scrollingElement.scrollTop).toBe(50)
        })

        describe('obstructions with `position: sticky`', function() {

          it('assumes a top obstruction with `position: sticky` is in fixed positioning mode', async function() {
            const $topNav = $fixture('[up-fixed=top]').css({
              position: 'sticky',
              'background-color': 'red',
              top: '10px',
              left: '0',
              right: '0',
              height: '100px',
            }).text('nav').appendTo(this.$container)

            up.reveal(this.$elements[2], { viewport: this.viewport })
            await wait()

            expect($(document).scrollTop()).toBe(
              this.clientHeight // scroll past @$elements[0]
              + 50              // scroll past @$elements[1]
              - 100             // obstruction height
              - 10              // obstruction's top property
            )
          })

          it('assumes a bottom obstruction with `position: sticky` is in fixed positioning mode', async function() {
            const $bottomNav = $fixture('[up-fixed=bottom]').css({
              position: 'sticky',
              'background-color': 'red',
              bottom: '10px',
              left: '0',
              right: '0',
              height: '100px',
            }).text('nav').appendTo(this.$container)

            up.reveal(this.$elements[1])
            await wait()

            expect($(document).scrollTop()).toBe(
              50     // height of elements[1]
              + 100  // obstruction height
              + 10   // obstruction's bottom property
            )
          })

        })

        it('does not crash when called with a CSS selector (bugfix)', function() {
          up.reveal('.container', { behavior: 'instant' })
          expect(true).toBe(true)
        })

        it('scrolls the viewport to the first row if the element is higher than the viewport', async function() {
          this.$elements[0].css({ height: '1000px' })
          this.$elements[1].css({ height: '3000px' })

          up.reveal(this.$elements[1])
          await wait()

          // [0] 0 ............ 999
          // [1] 1000 ........ 4999
          expect($(document).scrollTop()).toBe(1000)
        })

        it('only reveals the top number of pixels defined in config.revealMax', async function() {
          up.viewport.config.revealMax = 20

          const $viewport = $fixture('div').css({
            'position': 'absolute',
            'top': '50px',
            'left': '50px',
            'width': '100px',
            'height': '100px',
            'overflow-y': 'scroll'
          })
          const $elements = []
          u.each([0, 1, 2, 3, 4, 5], function() {
            const $element = $('<div>').css({ height: '50px' })
            $element.appendTo($viewport)
            $elements.push($element)
          })

          expect($viewport.scrollTop()).toBe(0)

          up.reveal($elements[3], { viewport: $viewport })
          await wait()

          expect($viewport.scrollTop()).toBe(50 + 20)

          up.reveal($elements[2], { viewport: $viewport })
          await wait()

          expect($viewport.scrollTop()).toBe(50 + 20)

          up.reveal($elements[5], { viewport: $viewport })
          await wait()

          expect($viewport.scrollTop()).toBe(150 + 20)

          up.reveal($elements[2], { viewport: $viewport })
          await wait()

          expect($viewport.scrollTop()).toBe(100)
        })

        describe('with { top: true } option', function() {
          it('scrolls the viewport to the first row of the element, even if that element is already fully revealed', async function() {
            this.$elements[0].css({ height: '20px' })

            up.reveal(this.$elements[1], { top: true, snap: false })

            await wait()
            // [0] 0 ............ 19
            // [1] 20 ........... 69
            // ---------------------
            // [2] 70 ......... 5069
            // ---------------------
            expect($(document).scrollTop()).toBe(20)
          })
        })
      })


      describe('when the viewport is a container with overflow-y: scroll', function() {

        it('reveals the given element', async function() {
          const $viewport = $fixture('div').css({
            'position': 'absolute',
            'top': '50px',
            'left': '50px',
            'width': '100px',
            'height': '100px',
            'overflow-y': 'scroll'
          })
          const $elements = []
          u.each([0, 1, 2, 3, 4, 5], function() {
            const $element = $('<div>').css({ height: '50px' })
            $element.appendTo($viewport)
            $elements.push($element)
          })

          // ------------
          // [0] 000..049
          // [1] 050..099
          // ------------
          // [2] 100..149
          // [3] 150..199
          // [4] 200..249
          // [5] 250..399
          expect($viewport.scrollTop()).toBe(0)

          // See that the view only scrolls down as little as possible
          // in order to reveal the element
          up.reveal($elements[3], { viewport: $viewport[0] })

          await wait()

          // [0] 000..049
          // [1] 050..099
          // ------------
          // [2] 100..149
          // [3] 150..199
          // ------------
          // [4] 200..249
          // [5] 250..299
          expect($viewport.scrollTop()).toBe(100)

          // See that the view doesn't move if the element
          // is already revealed
          up.reveal($elements[2], { viewport: $viewport[0] })

          await wait()

          expect($viewport.scrollTop()).toBe(100)

          // See that the view scrolls as far down as it cans
          // to show the bottom element
          up.reveal($elements[5], { viewport: $viewport[0] })

          await wait()

          // [0] 000..049
          // [1] 050..099
          // [2] 100..149
          // [3] 150..199
          // ------------
          // [4] 200..249
          // [5] 250..299
          // ------------
          expect($viewport.scrollTop()).toBe(200)

          up.reveal($elements[1], { viewport: $viewport[0] })

          await wait()

          // See that the view only scrolls up as little as possible
          // in order to reveal the element
          // [0] 000..049
          // ------------
          // [1] 050..099
          // [2] 100..149
          // ------------
          // [3] 150..199
          // [4] 200..249
          // [5] 250..299
          expect($viewport.scrollTop()).toBe(50)
        })
      })

      describe('with { padding } option', function() {

        const buildViewport = function() {
          return htmlFixtureList(`
            <div style="height: 100px; overflow-y: scroll">
              <div style="height: 50px">0</div>
              <div style="height: 50px">1</div>
              <div style="height: 50px">2</div>
              <div style="height: 50px">3</div>
              <div style="height: 50px">4</div>
            </div>
          `)
        }

        it('leaves the given number of pixels between the element and the viewport edge', async function() {
          const [viewport, ...elements] = buildViewport()

          up.reveal(elements[3], { viewport, padding: 10 })
          await wait()

          // Without padding we would scroll to 100, so element 3 (150..199) touches the bottom edge.
          expect(viewport.scrollTop).toBe(100 + 10)
        })

        it('defaults to up.viewport.config.revealPadding', async function() {
          up.viewport.config.revealPadding = 15
          const [viewport, ...elements] = buildViewport()

          up.reveal(elements[3], { viewport })
          await wait()

          expect(viewport.scrollTop).toBe(100 + 15)
        })
      })

      describe('with { behavior: "smooth" }', function() {
        it('animates the scroll motion', async function() {
          const highElement = fixture('.high', { style: { height: '10000px' } }) // ensure we can scroll
          const destination = fixture('.destination', { text: 'destination', style: { position: 'absolute', top: '20000px',height: '100px', background: 'red' } })

          expect(document.scrollingElement.scrollTop).toBe(0)

          // The browser fires scroll and scrollend events on the next frame. An earlier spec may have scrolled the
          // document back to the top, or removed the fixtures it had scrolled to, without a frame since.
          // We let those events fire now, so they don't resolve the promises for our own scroll.
          await jasmine.waitAnimationFrames(1)

          const scrollStarted = new Promise((resolve) => document.addEventListener('scroll', resolve, { once: true }))
          const scrollEnded = new Promise((resolve) => document.addEventListener('scrollend', resolve, { once: true }))
          const finalScrollTop = 20000 - document.scrollingElement.clientHeight + 100

          up.reveal(destination, { behavior: 'smooth' })

          // An instant scroll would have changed the position synchronously.
          expect(document.scrollingElement.scrollTop).toBe(0)

          // A smooth scroll starts on a later frame, which can take a while on a busy machine.
          await Promise.race([scrollStarted, wait(3000)])
          expect(document.scrollingElement.scrollTop).toBeGreaterThan(0)
          // The first frame of an animation is still on its way. An instant scroll on a later frame would be there.
          expect(document.scrollingElement.scrollTop).toBeLessThan(finalScrollTop)

          // Browsers without a scrollend event wait for the timeout.
          await Promise.race([scrollEnded, wait(3000)])
          expect(document.scrollingElement.scrollTop).toBe(finalScrollTop)
        })
      })

      describe('with { behavior: "auto" }', function() {
        it('uses smooth scrolling if the viewport has a `{ scroll-behavior: smooth }` style', async function() {
          const viewport = fixture('[up-viewport]', { style: {
            'position': 'absolute',
            'top': '50px',
            'left': '50px',
            'width': '100px',
            'height': '100px',
            'overflow-y': 'scroll',
            'scroll-behavior': 'smooth',
          } } )

          const before = e.affix(viewport, '#before', { style: { 'height': '20000px', 'background-color': 'yellow' } })
          const target = e.affix(viewport, '#target', { style: { 'height': '10px', 'background-color': 'red' } })
          const after = e.affix(viewport, '#after', { style: { 'height': '20000px', 'background-color': 'yellow' } })

          const scrollStarted = new Promise((resolve) => viewport.addEventListener('scroll', resolve, { once: true }))

          up.reveal(target, { behavior: 'auto', top: true })

          // An instant scroll would have changed the position synchronously.
          expect(viewport.scrollTop).toBe(0)

          // A smooth scroll starts on a later frame, which can take a while on a busy machine.
          await Promise.race([scrollStarted, wait(3000)])

          expect(viewport.scrollTop).toBeGreaterThan(0)
          // The first frame of an animation is still on its way to #target. An instant scroll on a later frame would be there.
          expect(viewport.scrollTop).toBeLessThan(target.offsetTop)
        })

        it('does not use smooth scrolling if the viewport has no `{ scroll-behavior }` style', async function() {
          const viewport = fixture('[up-viewport]', { style: {
            'position': 'absolute',
            'top': '50px',
            'left': '50px',
            'width': '100px',
            'height': '100px',
            'overflow-y': 'scroll',
            // 'scroll-behavior': 'auto',
          } } )

          const before = e.affix(viewport, '#before', { style: { 'height': '20000px', 'background-color': 'yellow' } })
          const target = e.affix(viewport, '#target', { style: { 'height': '10px', 'background-color': 'red' } })
          const after = e.affix(viewport, '#after', { style: { 'height': '20000px', 'background-color': 'yellow' } })

          // spyOn(viewport, 'scrollTo').and.callThrough()

          up.reveal(target, { behavior: 'auto', top: true })
          await wait(80)

          expect(viewport.scrollTop).toBe(20000)
        })
      })

      describe('without a { behavior } option', function() {
        it('defaults to { behavior: "instant" } to ignore a scroll-behavior set in CSS', function() {
          const viewport = fixture('#viewport[up-viewport]', { style: { 'height': '100px', 'overflow-y': 'scroll' } })
          const before = e.affix(viewport, '#before', { style: { 'height': '20000px' } })
          const target = e.affix(viewport, '#target', { style: { 'height': '10px' } })

          spyOn(viewport, 'scrollTo')

          up.reveal(target)

          expect(viewport.scrollTo).toHaveBeenCalledWith(jasmine.objectContaining({ behavior: 'instant' }))
        })
      })
    })

    if (up.migrate.loaded) {
      describe('up.scroll()', function() {

        it('scrolls the given viewport to the given Y position', function() {
          const viewport = fixture('.viewport[up-viewport]', { style: { height: '100px', 'overflow-y': 'scroll' } })
          const content = e.affix(viewport, '.content', { style: { height: '1000px' } })

          expect(viewport.scrollTop).toBe(0)

          up.scroll(viewport, 78)

          expect(viewport.scrollTop).toBe(78)
        })

        it('returns a promise', function() {
          const viewport = fixture('.viewport[up-viewport]')
          const value = up.scroll(viewport, 78)
          expect(value).toHaveKey('then')
        })
      })
    }

    describe('up.internal.revealHash()', function() {

      it('reveals an element with an ID matching the given #hash', async function() {
        const revealSpy = up.reveal.mock().and.returnValue(Promise.resolve())
        const $match = $fixture('div#hash')

        up.internal.revealHash('#hash')
        await wait()

        expect(revealSpy).toHaveBeenCalledWith($match[0], jasmine.anything())
      })

      it('reveals a named anchor matching the given #hash', async function() {
        const revealSpy = up.reveal.mock().and.returnValue(Promise.resolve())
        const $match = $fixture('a[name="hash"]')

        up.internal.revealHash('#hash')
        await wait()

        expect(revealSpy).toHaveBeenCalledWith($match[0], jasmine.anything())
      })

      it('returns a truthy value so up.FragmentScrolling knows that scrolling succeeded', function() {
        fixture('#hash')
        const result = up.internal.revealHash('#hash')
        expect(result).toBeTruthy()
      })

      describe('if no element or anchor matches the given #hash', function() {

        it('does not change the scroll position', async function() {
          fixture('.high', { style: { height: '10000px' } }) // Ensure we have a vertical scroll bar
          const revealSpy = up.reveal.mock()

          up.viewport.root.scrollTop = 50
          up.internal.revealHash('#hash')
          await wait()

          expect(revealSpy).not.toHaveBeenCalled()
          // Assert that we did not change the scroll position
          expect(up.viewport.root.scrollTop).toBe(50)
        })

        it('returns a falsy value so up.FragmentScrolling knows it needs to try the next option', function() {
          fixture('.high', { style: { height: '10000px' } }) // Ensure we have a vertical scroll bar
          const result = up.internal.revealHash('#hash')
          expect(result).toBeFalsy()
        })
      })
    })

    describe('up.internal.getViewportSubtree()', function() {

      it('returns descendant viewports of the given element', function() {
        const $motherViewport = $fixture('.mother[up-viewport]')
        const $element = $motherViewport.affix('.element')
        const $childViewport = $element.affix('.child[up-viewport]')
        const $grandChildViewport = $childViewport.affix('.grand-child[up-viewport]')
        const actual = up.internal.getViewportSubtree($element[0])
        const expected = $childViewport.add($grandChildViewport)

        expect(actual).toMatchList(expected)
      })

      it('returns the given element if it is a viewport', function() {
        const viewportElement = $fixture('.viewport[up-viewport]')[0]
        const results = up.internal.getViewportSubtree(viewportElement)
        expect(results).toMatchList([viewportElement])
      })
    })

    describe('up.internal.getViewportAround()', function() {
      it('returns viewports that  are either ancestors, descendants, or the given element itself', function() {
        const $motherViewport = $fixture('.mother[up-viewport]')
        const $element = $motherViewport.affix('.element')
        const $childViewport = $element.affix('.child[up-viewport]')
        const $grandChildViewport = $childViewport.affix('.grand-child[up-viewport]')
        const actual = up.internal.getViewportAround($element[0])
        const expected = $motherViewport.add($childViewport).add($grandChildViewport)

        expect(actual).toMatchList(expected)
      })
    })

    describe('up.viewport.get()', function() {

      it('seeks upwards from the given element', function() {
        up.viewport.config.viewportSelectors = ['.viewport1', '.viewport2']
        const $viewport1 = $fixture('.viewport1')
        const $viewport2 = $fixture('.viewport2')
        const $element = $fixture('div').appendTo($viewport2)
        expect(up.viewport.get($element)).toEqual($viewport2[0])
      })

      it('returns the given element if it is a configured viewport itself', function() {
        up.viewport.config.viewportSelectors = ['.viewport']
        const $viewport = $fixture('.viewport')
        expect(up.viewport.get($viewport)).toEqual($viewport[0])
      })

      describe('when no configured viewport matches', function() {

        afterEach(function() {
          this.resetBodyCSS?.()
          this.resetHTMLCSS?.()
        })

        it('falls back to the scrolling element', function() {
          const element = fixture('.element', { style: { height: '3000px' } })
          const result = up.viewport.get(element)
          expect(result).toBe(document.scrollingElement)
        })

        it('falls back to the scrolling element if <body> is configured to scroll (fix for Edge)', function() {
          const element = fixture('.element', { style: { height: '3000px' } })
          this.resetHTMLCSS = up.internal.setStyleTemp(document.documentElement, { 'overflow-y': 'hidden' })
          this.resetBodyCSS = up.internal.setStyleTemp(document.body, { 'overflow-y': 'scroll' })
          const result = up.viewport.get(element)
          expect(result).toBe(document.scrollingElement)
        })

        it('falls back to the scrolling element if <html> is configured to scroll (fix for Edge)', function() {
          const element = fixture('.element', { style: { height: '3000px' } })
          this.resetHTMLCSS = up.internal.setStyleTemp(document.documentElement, { 'overflow-y': 'scroll' })
          this.resetBodyCSS = up.internal.setStyleTemp(document.body, { 'overflow-y': 'hidden' })
          const result = up.viewport.get(element)
          expect(result).toBe(document.scrollingElement)
        })
      })
    })

    describe('up.viewport.restoreFocus()', function() {

      beforeEach(up.specUtil.assertTabFocused)

      it('restores the focus saved for the current layer when called without options', function() {
        const [input] = htmlFixtureList('<input type="text" name="email">')
        input.focus()
        up.viewport.saveFocus()
        input.blur()

        expect(up.viewport.restoreFocus()).toBe(true)
        expect(input).toBeFocused()
      })

      it('accepts a layer name as { layer } option', function() {
        const [input] = htmlFixtureList('<input type="text" name="email">')
        input.focus()
        up.viewport.saveFocus({ layer: 'root' })
        input.blur()

        expect(up.viewport.restoreFocus({ layer: 'root' })).toBe(true)
        expect(input).toBeFocused()
      })

      it('restores the focus saved for a given { location }', function() {
        const [input] = htmlFixtureList('<input type="text" name="email">')
        input.focus()
        up.viewport.saveFocus({ location: '/other-path' })
        input.blur()

        expect(up.viewport.restoreFocus({ location: '/other-path' })).toBe(true)
        expect(input).toBeFocused()
      })

      it("logs the restored element's target", function() {
        const [input] = htmlFixtureList('<input type="text" name="email">')
        input.focus()
        up.viewport.saveFocus()
        input.blur()
        const putsSpy = up.internal.printToStandard.mock()

        up.viewport.restoreFocus()

        expect(putsSpy).toHaveBeenCalledWith('up.viewport.restoreFocus()', 'Restored focus to "%s"', 'input[name="email"]')
      })

      it('returns false when the focused element had no derivable target', function() {
        const [element] = htmlFixtureList('<div tabindex="0">focusable</div>')
        element.focus()
        up.viewport.saveFocus()
        element.blur()

        expect(up.viewport.restoreFocus()).toBe(false)
        expect(element).not.toBeFocused()
      })

    })

    describe('up.viewport.restoreScroll()', function() {

      it('restores the scroll positions saved for a given { location }', function() {
        const [viewport] = htmlFixtureList(`
          <div id="viewport" up-viewport style="height: 100px; overflow-y: scroll">
            <div style="height: 1000px"></div>
          </div>
        `)
        viewport.scrollTop = 150
        up.viewport.saveScroll({ location: '/other-path' })
        viewport.scrollTop = 0

        expect(up.viewport.restoreScroll({ location: '/other-path' })).toBe(true)
        expect(viewport.scrollTop).toBe(150)
      })

      it("restores a viewport's previously saved scroll position", function() {
        const $viewport = $fixture('#viewport[up-viewport]').css({ height: '100px', overflowY: 'scroll' })
        const $content = $viewport.affix('.content').css({ height: '1000px' })
        up.hello($viewport)
        $viewport.scrollTop(50)
        up.viewport.saveScroll()
        $viewport.scrollTop(70)

        up.viewport.restoreScroll()

        expect($viewport.scrollTop()).toEqual(50)
      })

      it('does not restore scroll positions that were saved for another layer', async function() {
        const viewportHTML = `
          <div class="viewport" up-viewport style="height: 100px; overflow-y: scroll">
            <div style="height: 1000px">
            </div>
          </div>
        `

        makeLayers([
          { content: viewportHTML },
          { content: viewportHTML }
        ])

        await wait()

        this.rootViewport = up.fragment.get('.viewport', { layer: 'root' })
        this.overlayViewport = up.fragment.get('.viewport', { layer: 'overlay' })

        this.rootViewport.scrollTop = 10
        this.overlayViewport.scrollTop = 20

        up.viewport.saveScroll({ layer: 'root' })

        this.rootViewport.scrollTop = 0
        this.overlayViewport.scrollTop = 0

        up.viewport.restoreScroll({ layer: 'root' })

        await wait()

        expect(this.rootViewport.scrollTop).toBe(10)
        expect(this.overlayViewport.scrollTop).toBe(0)
      })

      it("returns true if a previous scroll position is known and could be restored", function() {
        const $viewport = $fixture('#viewport[up-viewport]').css({ height: '100px', overflowY: 'scroll' })
        const $content = $viewport.affix('.content').css({ height: '1000px' })
        up.hello($viewport)
        up.viewport.saveScroll()
        expect(up.viewport.restoreScroll()).toBe(true)
      })

      it("does not scroll and returns a falsey value if no previous scroll position is known", function() {
        const $viewport = $fixture('#viewport[up-viewport]').css({ height: '100px', overflowY: 'scroll' })
        const $content = $viewport.affix('.content').css({ height: '1000px' })
        $viewport.scrollTop(70)

        expect(up.viewport.restoreScroll()).toBeFalsy()
        expect($viewport.scrollTop()).toEqual(70)
      })
    })

    describe('up.viewport.lockScroll()', function() {

      beforeEach(function() {
        // A fixed width lets us assert the shift in browsers with overlay scrollbars, too.
        up.internal.rootScrollbarWidth.mock().and.returnValue(25)
        htmlFixtureList('<div style="height: 10000px"></div>')
      })

      it('hides the document scrollbar and pads the <body> by the scrollbar width', function() {
        fixtureStyle('body { padding-right: 40px }')
        expect(document).toHaveVerticalScrollbar()

        up.viewport.lockScroll()

        expect(document).not.toHaveVerticalScrollbar()
        expect(document.body).toHaveClass('up-scrollbar-away')
        expect(document.body).toHaveComputedStyle({ 'padding-right': '65px' })
      })

      it('shifts right-anchored elements by the scrollbar width', function() {
        const [anchored] = htmlFixtureList('<div up-anchored="right" style="position: fixed; top: 0; right: 70px"></div>')
        up.hello(anchored)

        up.viewport.lockScroll()

        expect(anchored).toHaveClass('up-scrollbar-away')
        expect(anchored).toHaveComputedStyle({ right: '95px' })
      })

      it('returns a function that restores the scrollbar and styles', function() {
        fixtureStyle('body { padding-right: 40px }')

        const unlock = up.viewport.lockScroll()
        unlock()

        expect(document).toHaveVerticalScrollbar()
        expect(document.body).not.toHaveClass('up-scrollbar-away')
        expect(document.body).toHaveComputedStyle({ 'padding-right': '40px' })
      })

      it('keeps the page locked until every lock is released', function() {
        const unlock1 = up.viewport.lockScroll()
        const unlock2 = up.viewport.lockScroll()

        unlock1()
        expect(document).not.toHaveVerticalScrollbar()

        unlock2()
        expect(document).toHaveVerticalScrollbar()
      })

      it('does nothing when the returned function is called a second time', function() {
        const unlock1 = up.viewport.lockScroll()
        const unlock2 = up.viewport.lockScroll()

        unlock1()
        unlock1()
        expect(document).not.toHaveVerticalScrollbar()

        unlock2()
        expect(document).toHaveVerticalScrollbar()
      })

      it('keeps the page locked when an overlay opens and closes while a lock is held', async function() {
        up.motion.config.enabled = false
        const unlock = up.viewport.lockScroll()

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(up.layer.count).toBe(2)

        await up.layer.dismiss()
        expect(up.layer.count).toBe(1)
        expect(document).not.toHaveVerticalScrollbar()

        unlock()
        expect(document).toHaveVerticalScrollbar()
      })

      it('keeps the page locked while an overlay is open, after the lock was released', async function() {
        up.motion.config.enabled = false
        const unlock = up.viewport.lockScroll()

        up.layer.open({ mode: 'modal', content: 'modal content' })
        expect(up.layer.count).toBe(2)

        unlock()
        expect(document).not.toHaveVerticalScrollbar()

        await up.layer.dismiss()
        expect(up.layer.count).toBe(1)
        expect(document).toHaveVerticalScrollbar()
      })
    })

    describe('up.internal.absolutize()', function() {

      afterEach(function() {
        $('up-bounds, .fixture').remove()
      })

      it('absolutely positions the element, preserving visual position and size', function() {
        const $element = $fixture('.element').text('element text').css({ paddingTop: '20px', paddingLeft: '20px' })

        expect($element.css('position')).toEqual('static')
        const previousDims = $element[0].getBoundingClientRect()

        up.internal.absolutize($element[0])

        expect($element.closest('up-bounds').css('position')).toEqual('absolute')

        const newDims = $element[0].getBoundingClientRect()
        expect(newDims).toEqual(previousDims)
      })

      it('accurately positions the ghost over an element with margins', function() {
        const $element = $fixture('.element').css({ margin: '40px' })
        const previousDims = $element[0].getBoundingClientRect()

        up.internal.absolutize($element[0])

        const newDims = $element[0].getBoundingClientRect()
        expect(newDims).toEqual(previousDims)
      })

      it("doesn't change the position of a child whose margins no longer collapse", function() {
        const $element = $fixture('.element')
        const $child = $('<div class="child">child text</div>').css({ margin: '40px' }).appendTo($element)
        const previousChildDims = $child[0].getBoundingClientRect()

        up.internal.absolutize($element[0])

        const newChildDims = $child[0].getBoundingClientRect()
        expect(newChildDims).toEqual(previousChildDims)
      })

      it('correctly positions an element within a scrolled body', function() {
        const $body = $('body')
        const $element1 = $('<div class="fixture"></div>').css({ height: '75px' }).prependTo($body)
        const $element2 = $('<div class="fixture"></div>').css({ height: '100px' }).insertAfter($element1)
        $body.scrollTop(33)

        const previousDims = $element2[0].getBoundingClientRect()

        up.internal.absolutize($element2[0])

        const newDims = $element2[0].getBoundingClientRect()
        expect(newDims).toEqual(previousDims)
      })

      it('correctly positions an element within a scrolled parent element (that has overflow-y: scroll)', function() {
        const $viewport = $fixture('div').css({
          overflowY: 'scroll',
          height: '50px'
        })

        const $element1 = $('<div class="fixture"></div>').css({ height: '75px' }).prependTo($viewport)
        const $element2 = $('<div class="fixture"></div>').css({ height: '100px' }).insertAfter($element1)
        $viewport.scrollTop(33)

        const previousDims = $element2[0].getBoundingClientRect()

        up.internal.absolutize($element2[0])

        const newDims = $element2[0].getBoundingClientRect()
        expect(newDims).toEqual(previousDims)
      })

      it('converts fixed elements within the copies to absolutely positioning (relative to the closest offset parent)', function() {
        const $element = $fixture('.element').css({
          position: 'absolute',
          top: '50px',
          left: '50px'
        })
        const $fixedChild = $('<div class="fixed-child" up-fixed></div>').css({
          position: 'fixed',
          left: '77px',
          top: '77px'
        })
        $fixedChild.appendTo($element)
        up.internal.absolutize($element[0])

        expect($fixedChild.css(['position', 'left', 'top'])).toEqual({
          position: 'absolute',
          left: '27px',
          top: '27px'
        })
      })

      it('does not convert hidden fixed elements within the element (bugfix)', function() {
        const [element, hiddenFixedChild] = htmlFixtureList(`
          <div class="element" style="position: absolute">
            <div class="hidden-fixed-child" up-fixed style="position: fixed; top: 10px; display: none"></div>
          </div>
        `)

        up.internal.absolutize(element)

        expect(hiddenFixedChild.style.position).toBe('fixed')
        expect(hiddenFixedChild.style.top).toBe('10px')
      })

      it("does not convert fixed elements outside the element's subtree (bugfix)", function() {
        const $element = $fixture('.element').css({ position: 'absolute' })
        const $fixedChild = $('<div class="fixed-child" up-fixed></div>').css({ position: 'fixed' })
        $fixedChild.appendTo($element)
        const $fixedSibling = $fixture('[up-fixed]').css({ position: 'fixed' })

        up.internal.absolutize($element[0])

        expect($fixedChild.css('position')).toEqual('absolute')
        expect($fixedSibling.css('position')).toEqual('fixed')
      })
    })
  })

  describe('HTML', function() {

    it('does not add focus-related classes to the <html> or <body> element (bugfix)', function() {
      expect(document.body).not.toHaveClass('up-focus-hidden')
      expect(document.body).not.toHaveClass('up-focus-visible')
      expect(document.documentElement).not.toHaveClass('up-focus-hidden')
      expect(document.documentElement).not.toHaveClass('up-focus-visible')
    })

  })
})
