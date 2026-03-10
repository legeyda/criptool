import * as React from 'react'

const criplib = require('criptool/crypto')

function useLazyState<T> (defaultValue: T): [T, (T) => boolean] {
  const [value, reactSetter] = React.useState<T>(defaultValue)
  return [
    value,
    function (newValue: T) {
      if (value != newValue) {
        reactSetter(newValue)
        return true
      }
      return false
    }
  ]
}

export function Mnemonic ({
  value,
  onChange,
  readOnly = false
}: {
  value: string
  onChange: (_: string) => void,
  readOnly?: boolean
}) {

  const [lengthState, setLengthState] = useLazyState(24)
  const [valueState, setValueState] = useLazyState('')

  const [generationParametersErrorMessage, valueErrorMessage] = evaluateState()

  // transientValue 
  // vaerror

  function evaluateState (): [string, string] {
    if (value) {
      const [valueError, normalizedValue, valueLength] =
        criplib.normalizeMnemonic(value)
      if (valueLength) {
        setLengthState(valueLength)
      }
      if (valueError) {
        setValueState(value)
        return [getGenerationParametersErrorMessage(), valueError]
      } else {
        setValueState(value)
        return ['', '']
      }
    } else {
      return [getGenerationParametersErrorMessage(), getValueErrorMessage()]
    }
  }

  function getGenerationParametersErrorMessage (): string {
    return criplib.generateMnemonic(lengthState)[0]
  }

  function getValueErrorMessage (): string {
    if (valueState) {
      const [valueStateError, normalizedValueState] = criplib.normalizeMnemonic(
        valueState,
        lengthState
      )
      if (valueStateError) {
        return 'wrong mnemonic: ' + valueStateError
      }
    }
    return ''
  }

  function fireChangeIfValid (
    mnemonic: string,
    length: number
  ) {
    const [error, normalizedMnemonic, mnemonicLength] =
      criplib.normalizeMnemonic(mnemonic, length)
    fireChange(!error ? normalizedMnemonic : '')
  }

  function onLengthChange (event) {
    const newLength = parseInt(event.target.value, 10)
    setLengthState(newLength)
    fireChangeIfValid(valueState, newLength)
  }

  function onValueChange (event) {
    const newValue = event.target.value
    setValueState(newValue)
    fireChangeIfValid(newValue, lengthState)
  }

  function fireChange (newValue: string) {
    if (!onChange) {
      return
    }
    if (newValue == value) {
      return
    }
    onChange(newValue)
  }

  function onGenerateClick (_) {
    if (generationParametersErrorMessage) {
      fireChange('')
      setValueState(generationParametersErrorMessage)
    }
    const [err, newValue, _length] = criplib.generateMnemonic(lengthState)
    if (err) {
      fireChange('')
      setValueState(err)
    } else {
      fireChange(newValue)
      setValueState(newValue)
    }
  }

  return (
    <div>
      <div>
        <select value={lengthState} onChange={onLengthChange}>
          {criplib.validMnemonicLengths.map(len => {
            return (
              <option key={len} value={len}>
                {len}
              </option>
            )
          })}
        </select>
      </div>
      <div>
        <textarea
          value={valueState}
          onChange={onValueChange}
          rows={5}
          cols={100}
          readOnly={readOnly}
        />
        <div>{valueErrorMessage && <p>{valueErrorMessage}</p>}</div>
        <p>{criplib.normalizeMnemonic(valueState)[1]}</p>
      </div>
      <div>
        <button
          onClick={onGenerateClick}
          disabled={generationParametersErrorMessage ? true : false}
        >
          Generate
        </button>
        <div>
          {generationParametersErrorMessage && (
            <p>{generationParametersErrorMessage}</p>
          )}
        </div>
      </div>
    </div>
  )
}

