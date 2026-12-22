import * as u from '../util.js'
import * as e from '../element.js'
import { canAnchorPositioning } from '../browser.js'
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
  // Set while the browser keeps the element at its anchor (CSS anchor positioning).
  declare _unanchor?: u.UndoFunction
  declare _syncFrame?: number
  declare _elementMargin: Record<'top' | 'right' | 'bottom' | 'left', number>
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
    // We read the margins once, so a sync only reads the boxes of the element and the anchor.
    // A computed margin is never blank.
    this._elementMargin = {
      top:    e.computedStyleNumber(element, 'margin-top')!,
      right:  e.computedStyleNumber(element, 'margin-right')!,
      bottom: e.computedStyleNumber(element, 'margin-bottom')!,
      left:   e.computedStyleNumber(element, 'margin-left')!
    }
    if (canAnchorPositioning()) {
      this._anchorWithCSS()
      this.checkAnchored()
    } else {
      this._follow()
    }
  }

  // The browser keeps the element at its anchor, with no lag and through any move of the anchor.
  // The anchor gets a unique anchor-name, which a custom property passes on to the element. The .up-css-anchored
  // class then positions the element (see layer.sass).
  _anchorWithCSS(): void {
    const name = '--up-anchor-' + u.uid()
    const names = e.computedStyle(this._anchor, 'anchor-name')
    // We keep the anchor's existing names, from the app or from another popup that is still closing.
    this._anchor.style.anchorName = (names === 'none' ? '' : names + ', ') + name
    this._unanchor = u.sequence(
      e.setStyleTemp(this._element, { '--up-position-anchor': name }),
      e.addClassTemp(this._element, 'up-css-anchored'),
      () => this._removeAnchorName(name),
    )
  }

  // We only remove our own name, since another popup may have added its name while we were closing.
  _removeAnchorName(name: string): void {
    const { style } = this._anchor
    const otherNames = style.anchorName.split(', ').filter((otherName) => otherName !== name).join(', ')
    // When a stylesheet gives the anchor its other names, we leave no inline value behind.
    style.anchorName = ''
    if (e.computedStyle(this._anchor, 'anchor-name') !== (otherNames || 'none')) {
      style.anchorName = otherNames
    }
  }

  // The browser may not position the element where we would, e.g. when it doesn't accept the anchor
  // from the element's place in the DOM, or when a transformed ancestor is in the way. Then we follow
  // the anchor with JavaScript. We check when we start, and after the element moved to a new parent.
  checkAnchored(): void {
    if (this._unanchor && Math.hypot(...this._distanceToTarget()) > 1) {
      this._unanchor()
      this._unanchor = undefined
      this._follow()
    }
  }

  // Without anchor positioning, we position the element absolutely, so it moves along when the document
  // or the overlay viewport containing it scrolls. We sync on other moves.
  _follow(): void {
    this._element.style.position = 'absolute'
    this._setOffset(0, 0)
    this.sync()
    this._unbind = u.sequence(
      // The callback takes the event, or up.on() would read [up-data] from the window.
      on(window, 'resize', (_event) => this._scheduleSync()),
      // Scroll events don't bubble, but a capturing listener on the document sees them all.
      // We sync when the document or an element around the anchor scrolls. When the element scrolled
      // along with the anchor, the sync writes nothing.
      on(document, 'scroll', { capture: true, passive: true }, (event) => {
        if ((event.target as Node).contains(this._anchor)) this._scheduleSync()
      }),
    )
  }

  stop(): void {
    // A popup that closes while opening, e.g. from an X-Up-Dismiss-Layer header, never started.
    this._unbind?.()
    this._unanchor?.()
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
    // While the browser keeps the element at its anchor, an inline position would beat the CSS insets.
    if (this._unanchor) return

    const [deltaLeft, deltaTop] = this._distanceToTarget()
    // We only write a position that changed. The browser rounds a fractional position to a fraction of
    // a pixel, so after a write the element may be off by a hundredth of a pixel, and an exact
    // comparison would write again on every sync.
    if (Math.hypot(deltaLeft, deltaTop) > 0.1) {
      this._setOffset(deltaLeft + this.offsetLeft, deltaTop + this.offsetTop)
    }
  }

  // Returns how far the element's border box is from where it belongs at its anchor, in viewport coordinates.
  // The rules for up-popup.up-css-anchored in layer.sass compute the same position in CSS. When you change one,
  // change the other.
  _distanceToTarget(): [number, number] {
    const elementBox = this._element.getBoundingClientRect()
    const elementMargin = this._elementMargin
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
            // anchored to anchor's horizontal center, grows equally to left/right.
            // We center the margin box, so unequal left and right margins shift the element.
            left = anchorBox.left + (0.5 * (anchorBox.width - elementBox.width + elementMargin.left - elementMargin.right))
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
            // anchored to anchor's vertical center, grows equally to top/bottom.
            // We center the margin box, so unequal top and bottom margins shift the element.
            top = anchorBox.top + (0.5 * (anchorBox.height - elementBox.height + elementMargin.top - elementMargin.bottom))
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

    if (u.isUndefined(left) || u.isUndefined(top)) {
      fail('Invalid tether constraints: %o', this._describeConstraints())
    }

    return [left - elementBox.left, top - elementBox.top]
  }

  _describeConstraints(): { position: string, align: string } {
    return { position: this._position, align: this._align }
  }

  _setOffset(left: number, top: number): void {
    this.offsetLeft = left
    this.offsetTop = top
    e.setInlineStyle(this._element, { left, top }, 'px')
  }
}
