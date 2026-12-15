# up.error

Functions and classes to deal with errors from Unpoly's rendering and network functions.

Functions like `up.render()`, `up.follow()` or `up.request()` return a promise that rejects when they fail.
Some of these rejections are expected, like an aborted request or an error response from the server.
`up.error.muteUncriticalRejection()` lets you ignore the expected rejections, while other errors still reach the error console.

Every error thrown by Unpoly inherits from `up.Error`. Its subclasses tell you what went wrong,
like a request that was aborted (`up.Aborted`), a server that could not be reached (`up.Offline`)
or a target selector that could not be matched (`up.CannotMatch`).

@learn-ref render-lifecycle#handling-errors

@namespace up.error

-----

# up.fail()

Throws an `up.Error` with the given message.

The message may contain [substitution marks](https://developer.mozilla.org/en-US/docs/Web/API/console#using_string_substitutions)
like `%s` or `%o`. Like in `console.log()`, they are replaced with the arguments that follow the message.

## Example

```js
up.fail('Division by zero')
up.fail('Unexpected result %o', result)
```

Because `up.fail()` never returns, it can end an expression:

```js
let form = up.form.get(element) || up.fail('No form for %o', element) // mark: up.fail('No form for %o', element)
```

@function up.fail
@param {string} message
  A message with details about the error.

  The message can contain [substitution marks](https://developer.mozilla.org/en-US/docs/Web/API/console#using_string_substitutions)
  like `%s` or `%o`.
@param {Array} ...vars
  Values that replace the substitution marks in the message.
@stable

-----

# up.error.muteUncriticalRejection()

Ignores the given promise's rejection when it is an expected outcome, like an aborted request or an error response.

When you call a function like `up.follow()` without handling its promise, browsers print
"Uncaught (in promise)" to the error console whenever that promise rejects. This also happens for
routine outcomes, like a request that was [aborted](/learn/aborting-requests)
or a server that responded with an [error code](/learn/error-responses).

This function registers a rejection handler that ignores the following rejections:

- An `AbortError`, like an `up.Aborted` error or a native `DOMException` with the name `'AbortError'`.
  Unpoly rejects with `up.Aborted` when a request or render pass was [aborted](/learn/aborting-requests).
- An `up.RenderResult`, which a rendering function rejects with after it rendered an [error response](/learn/error-responses).
- An `up.Response`, which `up.request()` rejects with when the server responds with an error code.

Any other rejection, like an `up.CannotMatch` or `up.Offline` error, or an exception in your own code,
still rejects the returned promise.

When you `await` the promise or handle its rejection yourself, you don't need this function.

## Example

A button reloads a fragment, but nothing waits for the reload to finish:

```js
document.querySelector('#refresh').addEventListener('click', () => {
  let job = up.reload('#notifications')
  up.error.muteUncriticalRejection(job) // mark: up.error.muteUncriticalRejection(job)
})
```

When the reload is aborted, or the server responds with an error code, nothing is printed to the error console.

@learn-ref render-lifecycle#handling-errors

@function up.error.muteUncriticalRejection
@param {Promise} promise
  The promise to mute.

  You may also pass an `up.RenderJob` or an `up.Request`.
@return {Promise}
  A promise that fulfills with the original promise's value, or with `undefined` when the
  original promise rejected with an expected rejection.

  When the original promise rejects with any other value, the returned promise rejects with that value.
@experimental
