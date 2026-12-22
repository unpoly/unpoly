import * as u from '../util.js'
import * as e from '../element.js'
import { canAnchorPositioning } from '../browser.js'
import { fail } from '../error.js'
import { on, type UnbindFunction } from '../event.js'
import { isAlive } from '../fragment.js'
import { rootHeight, rootWidth } from '../viewport.js'

// Where a popup sits relative to its anchor (`position`), and how it lines up with the anchor (`align`).
interface TetherOptions {
  anchor: HTMLElement
  align: string
  position: string
}

// The sides where a box starts and ends on one axis.
type Axis = readonly ['left', 'right'] | readonly ['top', 'bottom']
const HORIZONTAL: Axis = ['left', 'right']
const VERTICAL: Axis = ['top', 'bottom']

// How far to move a box, in viewport coordinates.
interface Distance {
  left: number
  top: number
}

export class Tether {
  declare _anchor: HTMLElement
  declare _align: string
  // The side of the anchor where the element sits. A flip may change it when starting.
  declare position: string
  declare _positionAxis: Axis
  declare _alignAxis: Axis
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
    this.position = options.position

    if ((this.position === 'top') || (this.position === 'bottom')) {
      this._positionAxis = VERTICAL
      this._alignAxis = HORIZONTAL
    } else {
      this._positionAxis = HORIZONTAL
      this._alignAxis = VERTICAL
    }
  }

  // With a { flip }, the element may open on the opposite side of the anchor when it doesn't fit.
  // With { css: false }, we follow the anchor with JavaScript, also where the browser could keep the element there.
  start(element: HTMLElement, { flip, css }: { flip?: boolean | 'auto', css: boolean }): void {
    this._element = element
    this._readMargins()
    if (css && canAnchorPositioning()) {
      this._anchorWithCSS()
    } else {
      this._follow()
    }
    // Either way the element is out of the flow now, so we can measure its size.
    if (flip) this._flipIfCramped()
    this.checkAnchored()
  }

  // We read the margins once, so a sync only reads the boxes of the element and the anchor.
  // A computed margin is never blank.
  _readMargins(): void {
    this._elementMargin = {
      top:    e.computedStyleNumber(this._element, 'margin-top')!,
      right:  e.computedStyleNumber(this._element, 'margin-right')!,
      bottom: e.computedStyleNumber(this._element, 'margin-bottom')!,
      left:   e.computedStyleNumber(this._element, 'margin-left')!
    }
  }

  // When the element doesn't fit on the screen at its side of the anchor, but fits on the opposite side,
  // we move it there. We only flip when starting, so the element never jumps while the user scrolls.
  _flipIfCramped(): void {
    const [start, end] = this._positionAxis
    const marginBox = this._marginBox()
    const screen = { top: 0, left: 0, bottom: rootHeight(), right: rootWidth() }
    // Whether the element with its margins fits on the screen at the given side of the anchor.
    // When the anchor is outside the screen, the element fits on neither side.
    const fitsAt = (position: string) => {
      const distance = this._distanceToTarget(position)[start]
      return (marginBox[start] + distance >= screen[start]) && (marginBox[end] + distance <= screen[end])
    }
    const opposite = (this.position === start) ? end : start
    if (!fitsAt(this.position) && fitsAt(opposite)) {
      this.position = opposite
      // The [position] attribute shows the real side, for styles like an arrow pointing to the anchor.
      // While anchored, the attribute also moves the element (see layer.sass).
      this._element.setAttribute('position', this.position)
      // Styles for the new side may have other margins.
      this._readMargins()
      this.sync()
    }
  }

  // The browser keeps the element at its anchor, following it without lag through scrolling and layout changes.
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
  // When a stylesheet gave the anchor other names, an inline copy of them stays behind. It changes nothing.
  _removeAnchorName(name: string): void {
    const { style } = this._anchor
    style.anchorName = style.anchorName.split(', ').filter((n) => n !== name).join(', ')
  }

  // The browser may not position the element where we would, e.g. when it doesn't accept the anchor
  // from the element's place in the DOM, or when a transformed ancestor is in the way. Then we follow
  // the anchor with JavaScript. We check when we start, and after the element moved to a new parent.
  checkAnchored(): void {
    if (this._unanchor) {
      const { left, top } = this._distanceToTarget()
      if (Math.hypot(left, top) > 1) this.followWithJS()
    }
  }

  // Follows the anchor with JavaScript from now on, also when the browser kept the element at its anchor so far.
  // Both ways compute the same position, so the element doesn't move.
  followWithJS(): void {
    if (this._unanchor) {
      this._unanchor()
      this._unanchor = undefined
      this._follow()
    }
  }

  // Without anchor positioning, the element is positioned absolutely (see layer.sass), so it moves along
  // when the document or the overlay viewport containing it scrolls. We sync on other moves.
  _follow(): void {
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

    const { left, top } = this._distanceToTarget()
    // We only write a position that changed. The browser rounds a fractional position to a fraction of
    // a pixel, so after a write the element may be off by a hundredth of a pixel, and an exact
    // comparison would write again on every sync.
    if (Math.hypot(left, top) > 0.1) {
      this._setOffset(left + this.offsetLeft, top + this.offsetTop)
    }
  }

  // Returns how far the element's border box is from where it belongs at its anchor, in viewport coordinates.
  // The rules for .up-css-anchored in layer.sass compute the same position in CSS. When you change one,
  // change the other.
  _distanceToTarget(position = this.position): Distance {
    // The element's margin box touches the anchor.
    const marginBox = this._marginBox()
    const anchorBox = this._anchor.getBoundingClientRect()
    const distance: Partial<Distance> = {}

    // On the axis of the position, the element sits outside the anchor.
    const [positionStart, positionEnd] = this._positionAxis
    if (position === positionStart) {
      // The element ends at the anchor's start, e.g. above the anchor.
      distance[positionStart] = anchorBox[positionStart] - marginBox[positionEnd]
    } else if (position === positionEnd) {
      // The element starts at the anchor's end, e.g. below the anchor.
      distance[positionStart] = anchorBox[positionEnd] - marginBox[positionStart]
    }

    // On the axis of the alignment, the element sits inside the anchor.
    const [alignStart, alignEnd] = this._alignAxis
    if (this._align === alignStart) {
      // The element starts at the anchor's start, e.g. at its left edge, and grows to the right.
      distance[alignStart] = anchorBox[alignStart] - marginBox[alignStart]
    } else if (this._align === alignEnd) {
      // The element ends at the anchor's end, e.g. at its right edge, and grows to the left.
      distance[alignStart] = anchorBox[alignEnd] - marginBox[alignEnd]
    } else if (this._align === 'center') {
      // The element's midpoint is at the anchor's midpoint. Unequal margins shift the element.
      distance[alignStart] = ((anchorBox[alignStart] + anchorBox[alignEnd]) - (marginBox[alignStart] + marginBox[alignEnd])) / 2
    }

    const { left, top } = distance
    if (u.isUndefined(left) || u.isUndefined(top)) {
      fail('Invalid tether constraints: %o', this._describeConstraints())
    }

    return { left, top }
  }

  _marginBox(): Record<'top' | 'right' | 'bottom' | 'left', number> {
    const elementBox = this._element.getBoundingClientRect()
    const margin = this._elementMargin
    return {
      top: elementBox.top - margin.top,
      right: elementBox.right + margin.right,
      bottom: elementBox.bottom + margin.bottom,
      left: elementBox.left - margin.left,
    }
  }

  _describeConstraints(): { position: string, align: string } {
    return { position: this.position, align: this._align }
  }

  _setOffset(left: number, top: number): void {
    this.offsetLeft = left
    this.offsetTop = top
    e.setInlineStyle(this._element, { left, top }, 'px')
  }
}
