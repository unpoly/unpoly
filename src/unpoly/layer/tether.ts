import * as u from '../util.js'
import * as e from '../element.js'
import { fail } from '../error.js'
import { on, type UnbindFunction } from '../event.js'
import { isAlive } from '../fragment.js'

// Where a popup sits relative to its anchor (`position`), and how it lines up with the anchor (`align`).
interface TetherOptions {
  anchor: HTMLElement
  align: string
  position: string
}

export class Tether {
  declare _anchor: HTMLElement
  declare _align: string
  declare _position: string
  declare _alignAxis: 'horizontal' | 'vertical'
  declare _element: HTMLElement
  declare _unbind?: UnbindFunction
  declare _syncFrame?: number
  declare offsetLeft: number
  declare offsetTop: number

  constructor(options: TetherOptions) {
    this._anchor = options.anchor
    this._align = options.align
    this._position = options.position

    this._alignAxis = (this._position === 'top') || (this._position === 'bottom') ? 'horizontal' : 'vertical'
  }

  start(element: HTMLElement): void {
    this._element = element
    // The element is positioned absolutely, so it moves along when the document or the overlay viewport
    // containing it scrolls. We only need to sync when something else moves the anchor.
    this._element.style.position = 'absolute'
    this._setOffset(0, 0)
    this.sync()
    this._unbind = u.sequence(
      // The callback takes the event, or up.on() would read [up-data] from the window.
      on(window, 'resize', (_event) => this._scheduleSync()),
      // Scroll events don't bubble, but a capturing listener on the document sees them all.
      // We sync when the document or an element around the anchor scrolls.
      on(document, 'scroll', { capture: true, passive: true }, (event) => {
        if ((event.target as Node).contains(this._anchor)) this._scheduleSync()
      }),
    )
  }

  stop(): void {
    // A popup that closes while opening, e.g. from an X-Up-Dismiss-Layer header, never started.
    this._unbind?.()
    cancelAnimationFrame(this._syncFrame ?? 0)
  }

  _scheduleSync(): void {
    // Sync at most once per frame, before the browser paints.
    this._syncFrame ??= requestAnimationFrame(() => {
      this._syncFrame = undefined
      this.sync()
    })
  }

  isAlive(): boolean {
    return isAlive(this._anchor)
  }

  sync(): void {
    const elementBox = this._element.getBoundingClientRect()

    // A computed margin is never blank.
    const elementMargin = {
      top:    e.computedStyleNumber(this._element, 'margin-top')!,
      right:  e.computedStyleNumber(this._element, 'margin-right')!,
      bottom: e.computedStyleNumber(this._element, 'margin-bottom')!,
      left:   e.computedStyleNumber(this._element, 'margin-left')!
    }

    const anchorBox = this._anchor.getBoundingClientRect()

    let left
    let top

    switch (this._alignAxis) {
      case 'horizontal': { // position is 'top' or 'bottom'
        switch (this._position) {
          case 'top':
            top = anchorBox.top - elementMargin.bottom - elementBox.height
            break
            // element
            // -------
            // margin
            // -------
            // anchor
          case 'bottom':
            top = anchorBox.top + anchorBox.height + elementMargin.top
            break
        }
            // anchor
            // ------
            // margin
            // ------
            // element
        switch (this._align) {
          case 'left':
            // anchored to anchor's left, grows to the right
            left = anchorBox.left + elementMargin.left
            break
            // mg | element
            // ------------
            // anchor
          case 'center':
            // anchored to anchor's horizontal center, grows equally to left/right
            left = anchorBox.left + (0.5 * (anchorBox.width - elementBox.width))
            break
            // e l e m e n t
            // -------------
            //    anchor
          case 'right':
            // anchored to anchor's right, grows to the left
            left = (anchorBox.left + anchorBox.width) - elementBox.width - elementMargin.right
            break
            // element | mg
            // ------------
            //       anchor
        }
        break
      }
      case 'vertical': { // position is 'left' or 'right'
        switch (this._align) {
          case 'top':
            // anchored to the top, grows to the bottom
            top = anchorBox.top + elementMargin.top
            break
            //  margin | anchor
            // --------|
            // element |
          case 'center':
            // anchored to anchor's vertical center, grows equally to left/right
            top = anchorBox.top + (0.5 * (anchorBox.height - elementBox.height))
            break
            //  ele |
            //  men | anchor
            //    t |
          case 'bottom':
            // anchored to the bottom, grows to the top
            top = (anchorBox.top + anchorBox.height) - elementBox.height - elementMargin.bottom
            break
            // element |
            // ------- |
            //  margin | anchor
        }
        switch (this._position) {
          case 'left':
            left = anchorBox.left - elementMargin.right - elementBox.width
            break
            // element | margin | anchor
          case 'right':
            left = anchorBox.left + anchorBox.width + elementMargin.left
            break
          // anchor | margin | element
        }
        break
      }
    }

    if (u.isDefined(left) && u.isDefined(top)) {
      this._moveTo(left, top)
    } else {
      fail('Invalid tether constraints: %o', this._describeConstraints())
    }
  }

  _describeConstraints(): { position: string, align: string } {
    return { position: this._position, align: this._align }
  }

  _moveTo(targetLeft: number, targetTop: number): void {
    const elementBox = this._element.getBoundingClientRect()
    this._setOffset(
      (targetLeft - elementBox.left) + this.offsetLeft,
      (targetTop - elementBox.top) + this.offsetTop
    )
  }

  _setOffset(left: number, top: number): void {
    this.offsetLeft = left
    this.offsetTop = top
    e.setInlineStyle(this._element, { left, top }, 'px')
  }
}
