const u = up.util
const $ = jQuery

describe('up.Params', function() {

  const encodeBrackets = function(str) {
    str = str.replace(/\[/g, '%5B')
    str = str.replace(/\]/g, '%5D')
    return str
  }

  beforeEach(function() {
    jasmine.addMatchers({
      toEqualAfterEncodingBrackets(util, customEqualityTesters) {
        return {
          compare(actual, expected) {
            return { pass: actual === encodeBrackets(expected) }
          }
        }
      }
    })
  })

  const toObject = (value) => new up.Params(value).toObject()
  const toQuery = (value) => new up.Params(value).toQuery()
  const toArray = (value) => new up.Params(value).toArray()
  const toFormData = (value) => new up.Params(value).toFormData()

  describe('#toQuery', function() {

    const encodedSpace = '%20'

    it('returns the query section for the given object', function() {
      const string = toQuery({ 'foo-key': 'foo value', 'bar-key': 'bar value' })
      expect(string).toEqual(`foo-key=foo${encodedSpace}value&bar-key=bar${encodedSpace}value`)
    })

    it('returns the query section for the given array with { name } and { value } keys', function() {
      const string = toQuery([
        { name: 'foo-key', value: 'foo value' },
        { name: 'bar-key', value: 'bar value' }
      ])
      expect(string).toEqual(`foo-key=foo${encodedSpace}value&bar-key=bar${encodedSpace}value`)
    })

    it('returns a given query string', function() {
      const string = toQuery('foo=bar')
      expect(string).toEqual('foo=bar')
    })

    it('returns an empty string for an empty object', function() {
      const string = toQuery({})
      expect(string).toEqual('')
    })

    it('returns an empty string for an empty string', function() {
      const string = toQuery('')
      expect(string).toEqual('')
    })

    it('returns an empty string for undefined', function() {
      const string = toQuery(undefined)
      expect(string).toEqual('')
    })

    it('URL-encodes characters in the key and value', function() {
      const string = toQuery({ 'äpfel': 'bäume' })
      expect(string).toEqual('%C3%A4pfel=b%C3%A4ume')
    })

    it("sets a blank value after the equal sign if a key's value is a blank string", function() {
      const string = toQuery({ 'foo': '' })
      expect(string).toEqual('foo=')
    })

    it('omits non-primitive values (like Files) from the given params', function() {
      // I would like to construct a File, but IE11 does not support the constructor
      const blob = new Blob([])
      const string = toQuery({ string: 'foo', blob })
      expect(string).toEqual('string=foo')
    })

    it("omits an equal sign if a key's value is null", function() {
      const string = toQuery({ 'foo': null })
      expect(string).toEqual('foo')
    })

    it('URL-encodes plus characters', function() {
      const string = toQuery({ 'my+key': 'my+value' })
      expect(string).toEqual('my%2Bkey=my%2Bvalue')
    })
  })

  describe('#toString()', function() {
    it('returns the query', function() {
      const params = new up.Params({ foo: 'foo value', bar: 'bar' })
      expect(params.toString()).toBe(params.toQuery())
    })
  })

  describe('#toArray', function() {

    it('normalized null to an empty array', function() {
      const array = toArray(null)
      expect(array).toEqual([])
    })

    it('normalized undefined to an empty array', function() {
      const array = toArray(undefined)
      expect(array).toEqual([])
    })

    it('normalizes an object hash to an array of objects with { name } and { value } keys', function() {
      const array = toArray({
        'foo-key': 'foo-value',
        'bar-key': 'bar-value'
      })
      expect(array).toEqual([
        { name: 'foo-key', value: 'foo-value' },
        { name: 'bar-key', value: 'bar-value' },
      ])
    })

    it('normalizes a FormData object to an array of objects with { name } and { value } keys', function() {
      const formData = new FormData()
      formData.append('foo-key', 'foo-value')
      formData.append('bar-key', 'bar-value')

      const array = toArray(formData)

      expect(array).toEqual([
        { name: 'foo-key', value: 'foo-value' },
        { name: 'bar-key', value: 'bar-value' },
      ])
    })

    it('builds multiple entries if the given object has array values', function() {
      const array = toArray({
        foo: ['1', '2'],
        bar: '3'
      })
      expect(array).toEqual([
        { name: 'foo', value: '1' },
        { name: 'foo', value: '2' },
        { name: 'bar', value: '3' },
      ])
    })

    it('returns a given array without modification', function() {
      const array = toArray([
        { name: 'foo-key', value: 'foo-value' },
        { name: 'bar-key', value: 'bar-value' },
      ])
      expect(array).toEqual([
        { name: 'foo-key', value: 'foo-value' },
        { name: 'bar-key', value: 'bar-value' },
      ])
    })

    it('does not URL-encode special characters in keys or values', function() {
      const array = toArray({
        'äpfel': 'bäume'
      })
      expect(array).toEqual([
        { name: 'äpfel', value: 'bäume' },
      ])
    })

    it('does not URL-encode spaces in keys or values', function() {
      const array = toArray({
        'my key': 'my value'
      })
      expect(array).toEqual([
        { name: 'my key', value: 'my value' },
      ])
    })

    it('does not URL-encode ampersands in keys or values', function() {
      const array = toArray({
        'my&key': 'my&value'
      })
      expect(array).toEqual([
        { name: 'my&key', value: 'my&value' },
      ])
    })

    it('does not URL-encode equal signs in keys or values', function() {
      const array = toArray({
        'my=key': 'my=value'
      })
      expect(array).toEqual([
        { name: 'my=key', value: 'my=value' },
      ])
    })
  })



  describe('#toFormData', function() {

    if (FormData.prototype.entries) {

      it('converts undefined to an empty FormData object', function() {
        const params = undefined
        const formData = toFormData(params)
        expect(toArray(formData)).toEqual([])
      })

      it('converts null to an empty FormData object', function() {
        const params = null
        const formData = toFormData(params)
        expect(toArray(formData)).toEqual([])
      })

      it('converts an object to a FormData object', function() {
        const params = {
          key1: 'value1',
          key2: 'value2'
        }
        const formData = toFormData(params)
        expect(toArray(formData)).toEqual([
          { name: 'key1', value: 'value1' },
          { name: 'key2', value: 'value2' },
        ])
      })

      it('returns a FormData with the same values', function() {
        const input = new FormData()
        input.append('foo', 'bar')

        const formData = toFormData(input)
        expect(formData.get('foo')).toEqual('bar')
      })

      it('converts a query string to a FormData object', function() {
        const params = 'key1=value1&key2=value2'
        const formData = toFormData(params)
        expect(toArray(formData)).toEqual([
          { name: 'key1', value: 'value1' },
          { name: 'key2', value: 'value2' },
        ])
      })

      it('unescapes percent-encoded characters from a query string', function() {
        const params = 'my%20key=my%20value'
        const formData = toFormData(params)
        expect(toArray(formData)).toEqual([
          { name: 'my key', value: 'my value' }
        ])
      })
    }
  })


  describe('#toObject', function() {

    it("parses a query string of flat key/value pairs", function() {
      expect(toObject("xfoo")).toEqual({ "xfoo": null })
      expect(toObject("foo=")).toEqual({ "foo": "" })
      expect(toObject("foo=bar")).toEqual({ "foo": "bar" })
      expect(toObject("foo=\"bar\"")).toEqual({ "foo": "\"bar\"" })

      expect(toObject("foo=bar&foo=quux")).toEqual({ "foo": "quux" })
      expect(toObject("foo&foo=")).toEqual({ "foo": "" })
      expect(toObject("foo=1&bar=2")).toEqual({ "foo": "1", "bar": "2" })
      expect(toObject("&foo=1&&bar=2")).toEqual({ "foo": "1", "bar": "2" })
      expect(toObject("foo&bar=")).toEqual({ "foo": null, "bar": "" })
      expect(toObject("foo=bar&baz=")).toEqual({ "foo": "bar", "baz": "" })
    })

    it('keeps further = characters in a query value', function() {
      expect(toObject("foo=bar=baz")).toEqual({ "foo": "bar=baz" })
      expect(toObject("foo=bar==")).toEqual({ "foo": "bar==" })
    })

    it('URL-decodes keys and values', function() {
      expect(toObject("my%20weird%20field=q1%212%22%27w%245%267%2Fz8%29%3F")).toEqual({ "my weird field": "q1!2\"'w$5&7/z8)?" })
      expect(toObject("a=b&pid%3D1234=1023")).toEqual({ "pid=1234": "1023", "a": "b" })
    })
    // expect(-> up.params.toObject("foo%81E=1")).toThrowError() # invalid byte sequence in UTF-8

    it('keeps the last value if the same key appears multiple time in the input', () => expect(toObject("foo=1&bar=2&foo=3")).toEqual({
      "foo": "3",
      "bar": "2"
    }))

    it('builds an array value if the key ends in "[]"', () => expect(toObject("foo[]=1&bar=2&foo[]=3")).toEqual({
      "foo[]": ["1", "3"],
      "bar": "2"
    }))

    it('builds an array value for a key matching a custom up.form.config.arrayParam function', function() {
      up.form.config.arrayParam = (name) => name.startsWith('list-')

      expect(toObject("list-foo=1&bar=2&list-foo=3&foo[]=4")).toEqual({
        "list-foo": ["1", "3"],
        "bar": "2",
        "foo[]": "4"
      })
    })

    it('ignores keys that would overwrite an Object prototype property', function() {
      const obj = toObject("foo=bar&hasOwnProperty=baz")
      expect(obj['foo']).toEqual('bar')
      expect(u.isFunction(obj['hasOwnProperty'])).toBe(true)
    })

    it('builds an object from the entries of a FormData object', function() {
      const formData = new FormData()
      formData.append('foo-key', 'foo-value')
      formData.append('bar-key', 'bar-value')

      const obj = toObject(formData)

      expect(obj).toEqual({
        'foo-key': 'foo-value',
        'bar-key': 'bar-value'
      })
    })
  })

  describe('#add', function() {

    it('adds a single key and value', function() {
      const params = new up.Params({ foo: 'one' })
      params.add('bar', 'two')
      expect(params.toObject()).toEqual({ foo: 'one', bar: 'two' })
    })

    it('stores multiple entries with the same name', function() {
      const params = new up.Params({ foo: 'one' })
      params.add('foo', 'two')
      expect(params.toArray()).toEqual([
        { name: 'foo', value: 'one' },
        { name: 'foo', value: 'two' }
      ])
    })
  })

  describe('#addAll', function() {

    it('appends entries from the given params without removing existing entries', function() {
      const params = new up.Params({ foo: 'one' })
      const formData = new FormData()
      formData.append('foo', 'four')

      params.addAll({ foo: 'two' })
      params.addAll('foo=three')
      params.addAll(formData)
      params.addAll(new up.Params({ foo: 'five' }))

      expect(params.getAll('foo')).toEqual(['one', 'two', 'three', 'four', 'five'])
    })
  })

  describe('#clear', function() {
    it('removes all entries', function() {
      const params = new up.Params({ foo: 'one', bar: 'two' })

      params.clear()

      expect(params.toArray()).toEqual([])
    })
  })

  describe('#getFirst', function() {
    it('returns the first value for the given name', function() {
      const params = new up.Params('foo=one&foo=two')
      expect(params.getFirst('foo')).toEqual('one')
    })

    it('returns undefined if no value is set for the given name', function() {
      const params = new up.Params({ foo: 'one' })
      expect(params.getFirst('bar')).toBeUndefined()
    })
  })

  describe('#get', function() {
    describe('(with object)', function() {

      it('returns the value for the given name', function() {
        const params = new up.Params({ foo: 'one', bar: 'two' })
        const value = params.get('bar')
        expect(value).toEqual('two')
      })

      it('returns undefined if no value is set for the given name', function() {
        const params = new up.Params({ foo: 'one' })
        const value = params.get('bar')
        expect(value).toBeUndefined()
      })

      it('returns undefined for names that are also a basic object property', function() {
        const params = new up.Params({})
        const value = params.get('hasOwnProperty')
        expect(value).toBeUndefined()
      })

      it('returns the first matching entries if there are are multiple entries with the same name', function() {
        const params = new up.Params('foo=one&foo=two')
        const value = params.get('foo')
        expect(value).toEqual('one')
      })
    })
  })

  describe('#getAll', function() {
    it('returns all entries with the given name', function() {
      const params = new up.Params({})
      params.add('foo', '1')
      params.add('foo', '2')

      expect(params.getAll('foo')).toEqual(['1', '2'])
    })

    it('returns all entries with the given array param name', function() {
      const params = new up.Params({})
      params.add('foo[]', '1')
      params.add('foo[]', '2')

      expect(params.getAll('foo[]')).toEqual(['1', '2'])
    })
  })

  describe('#delete', function() {
    it('deletes all entries with the given name', function() {
      const params = new up.Params()
      params.add('foo', '1')
      params.add('bar', '2')
      params.add('foo', '3')

      params.delete('foo')

      expect(params.toArray()).toEqual([{ name: 'bar', value: '2' }])
    })
  })

  describe('#set', function() {

    it('adds an entry with the given name and value', function() {
      const params = new up.Params()

      params.set('foo', '1')

      expect(params.toArray()).toEqual([{ name: 'foo', value: '1' }])
    })

    it('deletes any previous entries with the same name', function() {
      const params = new up.Params()
      params.add('foo', '1')
      params.add('bar', '2')
      params.add('foo', '3')

      params.set('foo', '4')

      expect(params.getAll('foo')).toEqual(['4'])
      expect(params.get('bar')).toEqual('2')
    })
  })

  describe('#toURL', function() {

    it('composes a URL from a base URL (without query section) and a query section', function() {
      const base = 'http://foo.bar/path'
      const params = new up.Params('key=value')
      expect(params.toURL(base)).toEqual('http://foo.bar/path?key=value')
    })

    it('accepts other forms of params (instead of query sections)', function() {
      const base = 'http://foo.bar/path'
      const params = new up.Params({ key: 'value' })
      expect(params.toURL(base)).toEqual('http://foo.bar/path?key=value')
    })

    it('adds more params to a base URL that already has a query section', function() {
      const base = 'http://foo.bar/path?key1=value1'
      const params = new up.Params({ key2: 'value2' })
      expect(params.toURL(base)).toEqual('http://foo.bar/path?key1=value1&key2=value2')
    })

    it('does not add a question mark to the base URL if the given params are blank', function() {
      const base = 'http://foo.bar/path'
      const params = new up.Params([])
      expect(params.toURL(base)).toEqual('http://foo.bar/path')
    })
  })

  describe('.stripURL', function() {
    it('returns the given URL without its query string', function() {
      expect(up.Params.stripURL('http://foo.com/path?key=value')).toEqual('http://foo.com/path')
    })
  })

  describe('.fromURL', function() {

    it('parses the query section from an URL, without leading question mark', function() {
      const url = 'http://foo.bar/path?key=value'
      const params = up.Params.fromURL(url)
      expect(params.toQuery()).toEqual('key=value')
    })

    it('parses no params if the URL has no query section', function() {
      const url = 'http://foo.bar/path'
      const params = up.Params.fromURL(url)
      expect(params.toArray()).toEqual([])
    })

    it('keeps an unescaped = in a query value', function() {
      const url = 'http://foo.bar/path?token=abc=def'
      const params = up.Params.fromURL(url)
      expect(params.toArray()).toEqual([{ name: 'token', value: 'abc=def' }])
    })
  })

  describe('.fromForm', function() {

    it('serializes a form with multiple inputs', function() {
      const $form = $fixture('form')
      $form.append('<input name="key1" value="value1">')
      $form.append('<input name="key2" value="value2">')

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key1', value: 'value1' },
        { name: 'key2', value: 'value2' },
      ])
    })

    it('serializes an <input type="text"> with its default [value]', function() {
      const $form = $fixture('form')
      $form.append('<input type="text" name="key" value="value-from-attribute">')

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value-from-attribute' }
      ])
    })

    it('serializes an <input type="text"> that had its value property changed by a script', function() {
      const $form = $fixture('form')
      const $input = $('<input type="text" name="key" value="value-from-attribute">').appendTo($form)
      $input[0].value = 'value-from-script'

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value-from-script' }
      ])
    })

    it('serializes an <input type="hidden"> with its default [value]', function() {
      const $form = $fixture('form')
      $form.append('<input type="hidden" name="key" value="value-from-attribute">')

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value-from-attribute' }
      ])
    })

    it('serializes an <input type="hidden"> that had its value property changed by a script', function() {
      const $form = $fixture('form')
      const $input = $('<input type="hidden" name="key" value="value-from-attribute">').appendTo($form)
      $input[0].value = 'value-from-script'

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value-from-script' }
      ])
    })

    it('seralizes a <select> with its default selected option', function() {
      const $form = $fixture('form')
      const $select = $('<select name="key"></select>').appendTo($form)
      const $option1 = $('<option value="value1">').appendTo($select)
      const $option2 = $('<option value="value2" selected>').appendTo($select)
      const $option3 = $('<option value="value3">').appendTo($select)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value2' }
      ])
    })

    it('seralizes a <select> that had its selection changed by a script', function() {
      const $form = $fixture('form')
      const $select = $('<select name="key"></select>').appendTo($form)
      const $option1 = $('<option value="value1">').appendTo($select)
      const $option2 = $('<option value="value2" selected>').appendTo($select)
      const $option3 = $('<option value="value3">').appendTo($select)

      $option2[0].selected = false
      $option3[0].selected = true

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value3' }
      ])
    })

    it('serializes a <select multiple> with multiple selected options into multiple params', function() {
      const $form = $fixture('form')
      const $select = $('<select name="key" multiple></select>').appendTo($form)
      const $option1 = $('<option value="value1">').appendTo($select)
      const $option2 = $('<option value="value2" selected>').appendTo($select)
      const $option3 = $('<option value="value3" selected>').appendTo($select)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value2' },
        { name: 'key', value: 'value3' }
      ])
    })

    it('serializes an <input type="file">', function() {
      const [form, input] = htmlFixtureList('<form><input type="file" name="key"></form>')
      input.files = fileList(new File(['content'], 'file.txt', { type: 'text/plain' }))

      const entries = up.Params.fromForm(form).toArray()
      expect(entries).toEqual([{ name: 'key', value: jasmine.any(File) }])
      expect(entries[0].value.name).toBe('file.txt')
    })

    it('serializes an <input type="file" multiple> into multiple params', function() {
      const [form, input] = htmlFixtureList('<form><input type="file" name="key" multiple></form>')
      input.files = fileList(
        new File(['one'], 'one.txt', { type: 'text/plain' }),
        new File(['two'], 'two.txt', { type: 'text/plain' }),
      )

      const entries = up.Params.fromForm(form).toArray()
      expect(entries.map((entry) => entry.name)).toEqual(['key', 'key'])
      expect(entries.map((entry) => entry.value.name)).toEqual(['one.txt', 'two.txt'])
    })

    it('serializes an <input type="file"> with no selected file as an empty File', function() {
      // The browser's form-data algorithm always produces an entry for a file input.
      // Because that entry is binary, such a form is sent as multipart/form-data.
      const [form] = htmlFixtureList('<form><input type="file" name="key"></form>')

      const params = up.Params.fromForm(form)
      const entries = params.toArray()
      expect(entries.length).toBe(1)
      expect(entries[0].value).toEqual(jasmine.any(File))
      expect(entries[0].value.size).toBe(0)
      expect(params.hasBinaryEntries()).toBe(true)
    })

    it('includes an <input type="checkbox"> that was [checked] by default', function() {
      const $form = $fixture('form')
      const $input = $('<input type="checkbox" name="key" value="value" checked>').appendTo($form)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value' }
      ])
    })

    it('includes an <input type="checkbox"> that was checked by a script', function() {
      const $form = $fixture('form')
      const $input = $('<input type="checkbox" name="key" value="value">').appendTo($form)
      $input[0].checked = true

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value' }
      ])
    })

    it('excludes an <input type="checkbox"> that is unchecked', function() {
      const $form = $fixture('form')
      const $input = $('<input type="checkbox" name="key" value="value">').appendTo($form)
      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([])
    })

    it('includes a checked <input type="radio"> in a radio button group that was [checked] by default', function() {
      const $form = $fixture('form')
      const $button1 = $('<input type="radio" name="key" value="value1">').appendTo($form)
      const $button2 = $('<input type="radio" name="key" value="value2" checked>').appendTo($form)
      const $button3 = $('<input type="radio" name="key" value="value3">').appendTo($form)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value2' }
      ])
    })

    it('includes a checked <input type="radio"> in a radio button group that was checked by a script', function() {
      const $form = $fixture('form')
      const $button1 = $('<input type="radio" name="key" value="value1">').appendTo($form)
      const $button2 = $('<input type="radio" name="key" value="value2" checked>').appendTo($form)
      const $button3 = $('<input type="radio" name="key" value="value3">').appendTo($form)

      $button2[0].checked = false
      $button3[0].checked = true

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value3' }
      ])
    })

    it('excludes an radio button group if no button is selected', function() {
      const $form = $fixture('form')
      const $button1 = $('<input type="radio" name="key" value="value1">').appendTo($form)
      const $button2 = $('<input type="radio" name="key" value="value2">').appendTo($form)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([])
    })

    it('excludes an <input> that is [disabled] by default', function() {
      const $form = $fixture('form')
      const $input = $('<input type="text" name="key" value="value" disabled>').appendTo($form)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([])
    })

    it('excludes an <input> that was disabled by a script', function() {
      const $form = $fixture('form')
      const $input = $('<input type="text" name="key" value="value">').appendTo($form)
      $input[0].disabled = true

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([])
    })

    it('excludes an <input> without a [name] attribute', function() {
      const $form = $fixture('form')
      const $input = $('<input type="text" value="value">').appendTo($form)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([])
    })

    it('serializes a <textarea>', function() {
      const [form, textArea] = htmlFixtureList('<form><textarea name="key">value</textarea></form>')

      expect(up.Params.fromForm(form).toArray()).toEqual([
        { name: 'key', value: 'value' },
      ])
    })

    it('serializes a <textarea> that had its value changed by a script', function() {
      const [form, textArea] = htmlFixtureList('<form><textarea name="key">value-from-markup</textarea></form>')
      textArea.value = 'value-from-script'

      expect(up.Params.fromForm(form).toArray()).toEqual([
        { name: 'key', value: 'value-from-script' },
      ])
    })

    it("serializes a field outside the form with a [form] attribute matching the form's ID", function() {
      const [form] = htmlFixtureList('<form id="form-id"><input name="inside" value="inside-value"></form>')
      htmlFixtureList('<input name="outside" value="outside-value" form="form-id">')

      expect(up.Params.fromForm(form).toArray()).toEqual([
        { name: 'inside', value: 'inside-value' },
        { name: 'outside', value: 'outside-value' },
      ])
    })

    it('serializes a field within the form whose [form] attribute points to another form only with that other form', function() {
      // Like in the browser, the [form] attribute takes precedence over the surrounding form.
      const [formA, , , formB] = htmlFixtureList(`
        <form id="form-a">
          <input name="own" value="own-value">
          <input name="foreign" value="foreign-value" form="form-b">
        </form>
        <form id="form-b"></form>
      `)

      expect(up.Params.fromForm(formA).toArray()).toEqual([
        { name: 'own', value: 'own-value' },
      ])
      expect(up.Params.fromForm(formB).toArray()).toEqual([
        { name: 'foreign', value: 'foreign-value' },
      ])
    })

    it("serializes a configured custom element outside the form with a [form] attribute", function() {
      // The browser ignores [form] on an element that is not form-associated, so only
      // Unpoly's own field lookup finds this control.
      up.form.config.fieldSelectors.push('test-form-field')

      const [form] = htmlFixtureList('<form id="form-id"><input name="inside" value="inside-value"></form>')
      htmlFixtureList('<test-form-field name="outside" value="outside-value" form="form-id"></test-form-field>')

      expect(up.Params.fromForm(form).toArray()).toEqual([
        { name: 'inside', value: 'inside-value' },
        { name: 'outside', value: 'outside-value' },
      ])
    })

    it('includes an <input readonly>', function() {
      const $form = $fixture('form')
      const $input = $('<input type="text" name="key" value="value" readonly>').appendTo($form)

      const params = up.Params.fromForm($form)
      expect(params.toArray()).toEqual([
        { name: 'key', value: 'value' }
      ])
    })

    describe('fields and buttons in other layers', function() {

      // A page rendered into an overlay usually repeats the ids of the page below it. The browser
      // resolves a [form] attribute by document order and ignores layers, so it can hand one
      // layer's field to another layer's form.
      //
      // The external field comes first, so we can tell from the param order whether the browser
      // serialized it as part of the form, or whether Unpoly added it afterwards.
      const html = (prefix) => `
        <div id="container">
          <test-form-associated-element name="external-field" value="${prefix}-external-value" form="my-form"></test-form-associated-element>
          <form id="my-form">
            <input name="own-field" value="${prefix}-own-value">
          </form>
        </div>
      `

      it("serializes the form's own and external fields when an overlay repeats its ids", async function() {
        htmlFixtureList(html('root'))
        await up.layer.open({ fragment: html('overlay') })

        const rootForm = up.fragment.get('#my-form', { layer: 'root' })

        expect(up.Params.fromForm(rootForm).toArray()).toEqual([
          { name: 'external-field', value: 'root-external-value' },
          { name: 'own-field', value: 'root-own-value' },
        ])
      })

      it("serializes an overlay form's own and external fields when the layer below repeats its ids", async function() {
        htmlFixtureList(html('root'))
        await up.layer.open({ fragment: html('overlay') })

        const overlayForm = up.fragment.get('#my-form', { layer: 'overlay' })

        expect(up.Params.fromForm(overlayForm).toArray()).toEqual([
          { name: 'external-field', value: 'overlay-external-value' },
          { name: 'own-field', value: 'overlay-own-value' },
        ])
      })

      it('does not serialize fields and buttons of a popup that is attached within the form', async function() {
        // The popup is appended to the [up-overlays] element within the form.
        const [form, ownField, opener] = htmlFixtureList(`
          <form>
            <input name="own-field" value="own-value">
            <a href="#" id="opener">open popup</a>
            <div up-overlays></div>
          </form>
        `)

        await up.layer.open({ mode: 'popup', origin: opener, fragment: `
          <div id="popup-content">
            <input name="popup-field" value="popup-value">
            <button type="button" name="popup-button" value="popup-button-value">Popup button</button>
          </div>
        ` })

        expect(form).toContain(up.layer.current.element)
        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'own-field', value: 'own-value' },
        ])
      })

      it('does not fail for a button in an overlay whose [form] attribute points to a form below', async function() {
        const [rootForm] = htmlFixtureList(`
          <form id="root-form">
            <input name="own-field" value="own-value">
          </form>
        `)
        await up.layer.open({ fragment: `
          <div id="overlay-content">
            <button type="button" name="overlay-button" value="overlay-button-value" form="root-form">Overlay button</button>
          </div>
        ` })

        expect(up.Params.fromForm(rootForm).toArray()).toEqual([
          { name: 'own-field', value: 'own-value' },
        ])
      })

      it('does not fail for a button in a closing overlay whose [form] attribute points to a form below', async function() {
        const [rootForm] = htmlFixtureList(`
          <form id="root-form">
            <input name="own-field" value="own-value">
          </form>
        `)
        await up.layer.open({ fragment: `
          <div id="overlay-content">
            <button type="button" name="overlay-button" value="overlay-button-value" form="root-form">Overlay button</button>
          </div>
        `, animation: false })
        let overlayElement = up.layer.current.element

        up.layer.dismiss(null, { animation: 'fade-out', duration: 1000 })

        // The overlay element is still attached while it animates out.
        expect(overlayElement).toBeAttached()
        expect(up.Params.fromForm(rootForm).toArray()).toEqual([
          { name: 'own-field', value: 'own-value' },
        ])
      })

      it('serializes an external field when a duplicate form id is in the same layer', function() {
        // Two forms sharing an id is invalid HTML, but the browser and Unpoly resolve it the
        // same way within one layer.
        const [form] = htmlFixtureList(`
          <form id="my-form">
            <input name="own-field" value="own-value">
          </form>
        `)
        htmlFixtureList('<form id="my-form"></form>')
        htmlFixtureList('<input name="external-field" value="external-value" form="my-form">')

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'own-field', value: 'own-value' },
          { name: 'external-field', value: 'external-value' },
        ])
      })

      describe('changes to the DOM', function() {

        // The root layer and an overlay repeat their ids. The root form contains the [up-overlays]
        // element, so the overlay is appended within the root form. A popup opened from the overlay
        // is appended to the overlay's viewport, so it is within the root form, too.
        const html = (prefix) => `
          <div id="container">
            <input name="external-field" value="${prefix}-external-value" form="my-form">
            <form id="my-form">
              <input name="own-field" value="${prefix}-own-value">
              <a href="#" class="opener">open popup</a>
              <div up-overlays></div>
              <button type="submit" name="button" value="${prefix}-button-value">Submit</button>
            </form>
          </div>
        `

        async function buildLayers() {
          htmlFixtureList(html('root'))
          let rootForm = up.fragment.get('#my-form', { layer: 'root' })
          await up.layer.open({ fragment: html('overlay') })
          let overlayForm = up.fragment.get('#my-form', { layer: 'overlay' })
          await up.layer.open({ mode: 'popup', origin: overlayForm.querySelector('.opener'), fragment: `
            <div id="popup-content">
              <input name="popup-field" value="popup-value">
            </div>
          ` })
          expect(rootForm).toContain(overlayForm)
          expect(rootForm).toContain(up.layer.current.element)
          return rootForm
        }

        it('restores the DOM after reading params', async function() {
          let rootForm = await buildLayers()
          let htmlBefore = document.body.innerHTML

          let params = up.Params.fromForm(rootForm).toArray()

          expect(params).toEqual([
            { name: 'external-field', value: 'root-external-value' },
            { name: 'own-field', value: 'root-own-value' },
            { name: 'button', value: 'root-button-value' },
          ])
          expect(document.body.innerHTML).toBe(htmlBefore)

          // We can read the same params a second time.
          expect(up.Params.fromForm(rootForm).toArray()).toEqual(params)
        })

        it('restores the DOM when it fails for a submit button of another form', async function() {
          let rootForm = await buildLayers()
          let overlayButton = up.fragment.get('#my-form button', { layer: 'overlay' })
          let htmlBefore = document.body.innerHTML

          expect(() => up.Params.fromForm(rootForm, { submitButton: overlayButton })).toThrowError()
          expect(document.body.innerHTML).toBe(htmlBefore)
        })

      })

    })

    describe('submit buttons', function() {

      it('includes the [name] and [value] of the first submit button', function() {
        const [form] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
            <button type="submit" name="action" value="save">Save</button>
            <button type="submit" name="action" value="preview">Preview</button>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
          { name: 'action', value: 'save' },
        ])
      })

      it('includes the [name] and [value] of a given { submitButton }', function() {
        const [form, , , preview] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
            <button type="submit" name="action" value="save">Save</button>
            <button type="submit" name="action" value="preview">Preview</button>
          </form>
        `)

        expect(up.Params.fromForm(form, { submitButton: preview }).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
          { name: 'action', value: 'preview' },
        ])
      })

      it('includes no submit button with { submitButton: false }', function() {
        const [form] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
            <button type="submit" name="action" value="save">Save</button>
          </form>
        `)

        expect(up.Params.fromForm(form, { submitButton: false }).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('includes the click coordinates of an <input type="image"> submit button', function() {
        const [form, , imageButton] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
            <input type="image" name="place" src="/image.png">
          </form>
        `)

        expect(up.Params.fromForm(form, { submitButton: imageButton }).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
          { name: 'place.x', value: '0' },
          { name: 'place.y', value: '0' },
        ])
      })

      it('ignores a <button type="reset"> with a [name]', function() {
        const [form] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
            <button type="reset" name="action" value="clear">Clear</button>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('ignores a submit button within the form whose [form] attribute points to another form', function() {
        // Like in the browser, the [form] attribute takes precedence over the surrounding form.
        const [form] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
            <button type="submit" name="action" value="save" form="other-form">Save</button>
          </form>
        `)
        htmlFixtureList('<form id="other-form"></form>')

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('fails when given a { submitButton } of another form', function() {
        const [form, , otherForm, otherButton] = htmlFixtureList(`
          <form>
            <input name="email" value="foo@example.com">
          </form>
          <form>
            <button type="submit" name="action" value="save">Save</button>
          </form>
        `)

        expect(() => up.Params.fromForm(form, { submitButton: otherButton })).toThrowError()
      })
    })

    it('ignores a { includeDisabled } option, which the browser algorithm cannot honor', function() {
      const [form] = htmlFixtureList(`
        <form>
          <input name="email" value="foo@example.com" disabled>
          <input name="city" value="Berlin">
        </form>
      `)

      expect(up.Params.fromForm(form, { includeDisabled: true }).toArray()).toEqual([
        { name: 'city', value: 'Berlin' },
      ])
    })

    describe('custom form fields', function() {

      it('serializes a form-associated custom element', function() {
        const [form] = htmlFixtureList(`
          <form>
            <test-form-associated-element name="email" value="foo@example.com"></test-form-associated-element>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('serializes a form-associated custom element only once when its tag is also configured in up.form.config.fieldSelectors', function() {
        // The guide recommends configuring the tag of a lazily defined element, which later becomes form-associated.
        up.form.config.fieldSelectors.push('test-form-associated-element')
        const [form] = htmlFixtureList(`
          <form>
            <test-form-associated-element name="email" value="foo@example.com"></test-form-associated-element>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('prefers a { name } property over the [name] attribute', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form, field] = htmlFixtureList(`
          <form>
            <test-form-field name="from-attribute" value="foo@example.com"></test-form-field>
          </form>
        `)
        // A component that does not reflect its property, then has it changed by a script.
        Object.defineProperty(field, 'name', { configurable: true, get() { return 'from-property' } })

        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'from-property', value: 'foo@example.com' },
        ])
      })

      it('prefers a { disabled } property over the [disabled] attribute', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form, field] = htmlFixtureList(`
          <form>
            <test-form-field name="email" value="foo@example.com" disabled></test-form-field>
          </form>
        `)
        // The property says enabled while the markup still says otherwise. The property is the
        // author's intent, so the field takes part.
        Object.defineProperty(field, 'disabled', { configurable: true, get() { return false } })

        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('serializes a form-associated custom element that has no { name } property', function() {
        // The browser reads the [name] attribute, so a custom element has no reason to expose
        // a property for it. Unpoly's own field walking must fall back to the attribute.
        const [form] = htmlFixtureList(`
          <form>
            <test-attribute-named-field name="email" value="foo@example.com"></test-attribute-named-field>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('serializes a custom element that is configured in up.form.config.fieldSelectors', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form] = htmlFixtureList(`
          <form>
            <test-form-field name="email" value="foo@example.com"></test-form-field>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('does not serialize a form-associated custom element inside a <fieldset disabled>', function() {
        const [form] = htmlFixtureList(`
          <form>
            <fieldset disabled>
              <test-form-associated-element name="email" value="foo@example.com"></test-form-associated-element>
            </fieldset>
            <input name="city" value="Berlin">
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'city', value: 'Berlin' },
        ])
      })

      it('does not serialize a configured custom element inside a <fieldset disabled>, like the browser omits native and form-associated fields there', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form] = htmlFixtureList(`
          <form>
            <fieldset disabled>
              <input name="native-inside" value="native-inside-value">
              <test-form-associated-element name="associated-inside" value="associated-inside-value"></test-form-associated-element>
              <test-form-field name="configured-inside" value="configured-inside-value"></test-form-field>
            </fieldset>
            <test-form-field name="configured-outside" value="configured-outside-value"></test-form-field>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'configured-outside', value: 'configured-outside-value' },
        ])
      })

      it('does not serialize a configured custom element without a readable value', function() {
        up.form.config.fieldSelectors.push('test-valueless-field')

        const [form] = htmlFixtureList(`
          <form>
            <test-valueless-field name="email"></test-valueless-field>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([])
      })

      it('does not serialize a custom element that is neither form-associated nor configured', function() {
        const [form] = htmlFixtureList(`
          <form>
            <test-form-field name="email" value="foo@example.com"></test-form-field>
          </form>
        `)

        expect(up.Params.fromForm(form).toArray()).toEqual([])
      })

      it('serializes the native field that a custom control keeps hidden and synced', function() {
        // The pattern that needs nothing from Unpoly: a compiler renders the custom UI,
        // but the native field stays in the form and carries the value.
        up.compiler('.pills', function(pills) {
          let select = pills.querySelector('select')
          for (let pill of pills.querySelectorAll('button')) {
            pill.addEventListener('click', () => select.value = pill.textContent)
          }
        })

        const [form] = htmlFixtureList(`
          <form>
            <div class="pills">
              <select name="size" hidden>
                <option value="S">S</option>
                <option value="M">M</option>
              </select>
              <button type="button">M</button>
            </div>
          </form>
        `)
        up.hello(form)

        Trigger.clickSequence(form.querySelector('button'))

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'size', value: 'M' },
        ])
      })

      it('includes values added by a formdata event listener', function() {
        const [form] = htmlFixtureList('<form><input name="email" value="foo@example.com"></form>')
        form.addEventListener('formdata', (event) => event.formData.append('csrf', 'token'))

        expect(up.Params.fromForm(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
          { name: 'csrf', value: 'token' },
        ])
      })

    })

  })

  describe('.fromContainer', function() {

    it('serializes the fields within the given container', function() {
      const [, container] = htmlFixtureList(`
        <form>
          <div id="container">
            <input name="email" value="foo@example.com">
            <input name="city" value="Berlin">
          </div>
        </form>
      `)

      expect(up.Params.fromContainer(container).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
        { name: 'city', value: 'Berlin' },
      ])
    })

    it('ignores reset buttons, which a submission would not send either', function() {
      const [form] = htmlFixtureList(`
        <form>
          <input name="email" value="foo@example.com">
          <button type="reset" name="reset-button" value="clear">Clear</button>
          <input type="reset" name="reset-input" value="clear">
        </form>
      `)

      expect(up.Params.fromContainer(form).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
      ])
    })

    it('ignores fields outside the given container', function() {
      const [, container] = htmlFixtureList(`
        <form>
          <div id="container">
            <input name="email" value="foo@example.com">
          </div>
          <input name="city" value="Berlin">
        </form>
      `)

      expect(up.Params.fromContainer(container).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
      ])
    })

    it('serializes the given element if it is itself a field', function() {
      const [, field] = htmlFixtureList('<form><input name="email" value="foo@example.com"></form>')

      expect(up.Params.fromContainer(field).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
      ])
    })

    it('ignores a [disabled] field', function() {
      const [form] = htmlFixtureList(`
        <form>
          <input name="email" value="foo@example.com" disabled>
          <input name="city" value="Berlin">
        </form>
      `)

      expect(up.Params.fromContainer(form).toArray()).toEqual([
        { name: 'city', value: 'Berlin' },
      ])
    })

    it('includes a [disabled] field with { includeDisabled: true }', function() {
      const [form] = htmlFixtureList(`
        <form>
          <input name="email" value="foo@example.com" disabled>
          <input name="city" value="Berlin">
        </form>
      `)

      expect(up.Params.fromContainer(form, { includeDisabled: true }).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
        { name: 'city', value: 'Berlin' },
      ])
    })

    describe('custom form fields', function() {

      it('serializes a custom element that is configured in up.form.config.fieldSelectors', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form] = htmlFixtureList(`
          <form>
            <test-form-field name="email" value="foo@example.com"></test-form-field>
          </form>
        `)

        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('ignores a form-associated custom element that is [disabled] but has no property', function() {
        const [form] = htmlFixtureList(`
          <form>
            <test-attribute-named-field name="email" value="foo@example.com" disabled></test-attribute-named-field>
            <input name="city" value="Berlin">
          </form>
        `)

        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'city', value: 'Berlin' },
        ])
      })

      it('includes it with { includeDisabled: true }', function() {
        const [form] = htmlFixtureList(`
          <form>
            <test-attribute-named-field name="email" value="foo@example.com" disabled></test-attribute-named-field>
          </form>
        `)

        expect(up.Params.fromContainer(form, { includeDisabled: true }).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('ignores a configured custom element that is [disabled]', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form] = htmlFixtureList(`
          <form>
            <test-form-field name="email" value="foo@example.com" disabled></test-form-field>
          </form>
        `)

        expect(up.Params.fromContainer(form).toArray()).toEqual([])
      })

      it('includes a [disabled] configured custom element with { includeDisabled: true }', function() {
        up.form.config.fieldSelectors.push('test-form-field')

        const [form] = htmlFixtureList(`
          <form>
            <test-form-field name="email" value="foo@example.com" disabled></test-form-field>
          </form>
        `)

        expect(up.Params.fromContainer(form, { includeDisabled: true }).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
      })

      it('includes a field inside a <fieldset disabled>, unlike a submission', function() {
        // up.Params.fromForm() honors the browser's algorithm, which omits such a field. The
        // watch path reads the { disabled } property, which an ancestor fieldset does not set.
        const [form] = htmlFixtureList(`
          <form>
            <fieldset disabled>
              <input name="email" value="foo@example.com">
            </fieldset>
          </form>
        `)

        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
        expect(up.Params.fromForm(form).toArray()).toEqual([])
      })

      it('does not run formdata listeners, which only affect submissions', function() {
        const [form] = htmlFixtureList('<form><input name="email" value="foo@example.com"></form>')
        const listener = jasmine.createSpy('formdata listener')
        form.addEventListener('formdata', listener)

        expect(up.Params.fromContainer(form).toArray()).toEqual([
          { name: 'email', value: 'foo@example.com' },
        ])
        expect(listener).not.toHaveBeenCalled()
      })

    })
  })

  describe('.fromFields', function() {

    it('serializes the given list of fields', function() {
      const [, email, city] = htmlFixtureList(`
        <form>
          <input name="email" value="foo@example.com">
          <input name="city" value="Berlin">
        </form>
      `)

      expect(up.Params.fromFields([email, city]).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
        { name: 'city', value: 'Berlin' },
      ])
    })

    it('serializes a single field that is not wrapped in a list', function() {
      const [, email] = htmlFixtureList('<form><input name="email" value="foo@example.com"></form>')

      expect(up.Params.fromFields(email).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
      ])
    })

    it('ignores a field without a [name]', function() {
      const [, unnamed] = htmlFixtureList('<form><input value="foo@example.com"></form>')

      expect(up.Params.fromFields(unnamed).toArray()).toEqual([])
    })

    it('ignores a [disabled] field', function() {
      const [, disabled] = htmlFixtureList('<form><input name="email" value="foo@example.com" disabled></form>')

      expect(up.Params.fromFields(disabled).toArray()).toEqual([])
    })

    it('includes a [disabled] field with { includeDisabled: true }', function() {
      const [, disabled] = htmlFixtureList('<form><input name="email" value="foo@example.com" disabled></form>')

      expect(up.Params.fromFields(disabled, { includeDisabled: true }).toArray()).toEqual([
        { name: 'email', value: 'foo@example.com' },
      ])
    })
  })

})
