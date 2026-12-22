import * as u from './util.js'
import { Aborted } from './error.js'
import { mockable } from './mockable.js'

export const submitForm = mockable(function submitForm(form: HTMLFormElement): void {
  form.submit()
})

// Don't memoize so a build may publish window.jQuery after Unpoly was loaded
export function canJQuery(): boolean {
  return !!window.jQuery
}

// Whether the browser can keep a popup at its anchor with CSS (see Tether).
// We check the features that layer.sass uses, since Chrome 125 to 128 shipped some of them under other names.
export const canAnchorPositioning = mockable(function canAnchorPositioning(): boolean {
  return CSS.supports('top', 'anchor(bottom)') && CSS.supports('justify-self', 'anchor-center')
})

export function popCookie(name: string): string | undefined {
  let value = document.cookie.match(new RegExp(name+"=(\\w+)"))?.[1]
  if (value) {
    document.cookie = name + '=;Max-Age=0;Path=/'
    return value
  }
}

export const assertConfirmed = mockable(function assertConfirmed(options: { confirm?: string | boolean }): true {
  const confirmed = !u.isString(options.confirm) || !options.confirm || window.confirm(options.confirm)
  if (!confirmed) {
    throw new Aborted('User canceled action')
  }
  return true
})
