const u = up.util

describe('up.error', function() {

  describe('up.fail()', function() {

    it('throws an up.Error with the given message', function() {
      expect(() => up.fail('Division by zero')).toThrowMatching((error) =>
        error instanceof up.Error && error.message === 'Division by zero'
      )
    })

    it('replaces substitution marks in the message with the arguments that follow it', function() {
      expect(() => up.fail('Expected %s, got %o', 'foo', 'bar')).toThrowMatching((error) =>
        error.message === 'Expected foo, got "bar"'
      )
    })
  })

  describe('up.error.muteUncriticalRejection()', function() {

    it('does not mute a fulfilled promise', async function() {
      const value = 'fulfillment value'
      const promise = Promise.resolve(value)
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeResolvedTo(value)
    })

    it('mutes a rejected promise if the rejection value is an up.Response', async function() {
      const response = new up.Response()
      const promise = Promise.reject(response)
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeResolved()
    })

    it('mutes a rejected promise if the rejection value is an up.RenderResult', async function() {
      const renderResult = new up.RenderResult()
      const promise = Promise.reject(renderResult)
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeResolved()
    })

    it('mutes a rejected promise if the rejection value is an instance of a subclass of up.Response', async function() {
      const ResponseSubclass = class extends up.Response {}
      const promise = Promise.reject(new ResponseSubclass())
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeResolved()
    })

    it('mutes a rejected promise if the rejection value is an AbortError', async function() {
      const abortError = new up.Aborted('User aborted')
      const promise = Promise.reject(abortError)
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeResolved()
    })

    it('mutes a rejected promise if the rejection value is a native AbortError', async function() {
      const abortError = new DOMException('Aborted by the browser', 'AbortError')
      const promise = Promise.reject(abortError)
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeResolved()
    })

    it('does not mute a rejected promise with another rejection value', async function() {
      const error = new Error('other error')
      const promise = Promise.reject(error)
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeRejectedWith(error)
    })

    it('does not mute a rejected promise if the rejection value is not an object', async function() {
      const promise = Promise.reject('reason')
      const mutedPromise = up.error.muteUncriticalRejection(promise)

      await expectAsync(mutedPromise).toBeRejectedWith('reason')
    })
  })

  describe('up.internal.guard()', function() {

    it('calls the given function and returns its return value', function() {
      let fn = () => 123
      expect(up.internal.guard(fn)).toBe(123)
    })

    describe('when the function throws an error', function() {

      it('does not crash', async function() {
        await jasmine.spyOnGlobalErrorsAsync(async function() {
          let fn = () => { throw new Error('error message') }
          let runGuarded = () => up.internal.guard(fn)
          expect(runGuarded).not.toThrowError()
        })
      })

      it('returns undefined', async function() {
        await jasmine.spyOnGlobalErrorsAsync(async function() {
          let fn = () => { throw new Error('error message') }
          expect(up.internal.guard(fn)).toBe(undefined)
        })
      })

      it('emits an error event for the error', async function() {
        let error = new Error('error message')
        let fn = () => { throw error }

        await jasmine.expectGlobalError(error, async function() {
          up.internal.guard(fn)
        })
      })

    })

  })

  describe('up.internal.guardFn()', function() {

    it('returns a function that calls the given functions', function() {
      let fn = jasmine.createSpy('wrapped function').and.returnValue(123)
      let guarded = up.internal.guardFn(fn)

      expect(guarded).toEqual(jasmine.any(Function))
      expect(fn).not.toHaveBeenCalled()

      expect(guarded('arg0', 'arg1')).toBe(123)
      expect(fn).toHaveBeenCalledWith('arg0', 'arg1')
    })

    it('calls the wrapped function with a guard', async function() {
      let error = new Error('error message')
      let fn = jasmine.createSpy('wrapped function').and.throwError(error)
      let guarded = up.internal.guardFn(fn)

      await jasmine.expectGlobalError(error, async function() {
        expect(guarded).not.toThrowError()
      })
    })

  })

  describe('up.Error', function() {

    it("names each error class after its public name", function() {
      for (let name of ['Error', 'Blocked', 'CannotMatch', 'CannotParse', 'CannotTarget', 'Offline']) {
        const error = new up[name]('message')
        expect(error.name).toBe('up.' + name)
        expect(error.toString()).toBe(`up.${name}: message`)
      }
    })

    it("names the internal up.internal.NotImplemented, which abstract methods throw", function() {
      const error = new up.internal.NotImplemented('message')
      expect(error.name).toBe('up.NotImplemented')
      expect(error.toString()).toBe('up.NotImplemented: message')
    })

    it("does not depend on the class name, which a minifier may drop", function() {
      const MinifiedError = class extends up.Error {
        get [Symbol.toStringTag]() { return 'up.Minified' }
      }
      Object.defineProperty(MinifiedError, 'name', { value: '' })

      const error = new MinifiedError('message')
      expect(error.name).toBe('up.Minified')
      expect(error.toString()).toBe('up.Minified: message')
    })

    it("lets a subclass assign its own [Symbol.toStringTag], which becomes the error's name", function() {
      class AppError extends up.Error {}
      AppError.prototype[Symbol.toStringTag] = 'AppError'

      const error = new AppError('message')
      expect(error.name).toBe('AppError')
      expect(error.toString()).toBe('AppError: message')

      error[Symbol.toStringTag] = 'AppError.Instance'
      expect(Object.prototype.toString.call(error)).toBe('[object AppError.Instance]')
    })

    it("names an up.Aborted error 'AbortError', like a native abort error", function() {
      const error = new up.Aborted('message')
      expect(error.name).toBe('AbortError')
      expect(error.toString()).toBe('AbortError: message')
    })

  })


  if (up.migrate.loaded) {
    describe('up.CannotCompile', function() {
      it('is still an error class, with a warning that it is no longer thrown (deprecated)', function() {
        const warnSpy = up.migrate.warn.mock()
        expect(new up.CannotCompile()).toEqual(jasmine.any(up.Error))
        expect(warnSpy).toHaveBeenCalledWith(jasmine.stringContaining('up.CannotCompile is no longer thrown'))
      })

      it('is named up.CannotCompile', function() {
        up.migrate.warn.mock()
        expect(new up.CannotCompile().name).toBe('up.CannotCompile')
        expect(up.CannotCompile.name).toBe('up.CannotCompile')
        // A data property on the class's own prototype, since Chrome ignores a getter (see src/unpoly.ts).
        expect(Object.getOwnPropertyDescriptor(up.CannotCompile.prototype, Symbol.toStringTag)?.value).toBe('up.CannotCompile')
      })
    })
  }

})
