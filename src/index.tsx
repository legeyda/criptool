import * as React from 'react'
const ReactDOM = require('react-dom/client')
import $ = require('jquery')
const QRCode = require('qrcode')

const criplib = require('criptool/crypto')

const Mnemonic = require('criptool/phrase').Mnemonic

class CriptoolApp extends React.Component {
  state = { phrase1: '', phrase2: '', finalPhrase: '', publicText: '', publicQR: '' }
  render () {

    const mnemonic1=React.createRef();
    const mnemonic2=React.createRef();
    const mnemonic3=React.createRef();

    return (
      <div>
        <h1>Input A</h1>
        <Mnemonic value={this.state.phrase1} onChange={this.onPhrase1Change} />
        
        <h1>Input B</h1>
        <Mnemonic value={this.state.phrase2} onChange={this.onPhrase2Change} />
        
        <h1>XOR result</h1>
        <Mnemonic value={this.state.finalPhrase} onChange={this.onFinalPhraseChange} />
        
        <pre>{this.state.publicText || '<empty>'}</pre>
        {this.state.publicQR && <img src={this.state.publicQR} />}
      </div>
    )
  }

  onPhrase1Change = (value: string) => {
    this.setState({ phrase1: value })
    const finalPhrase = criplib.xorMnemonics(value, this.state.phrase2)
    this.setState({ finalPhrase: finalPhrase })
    this.handlePublicText(finalPhrase)

  }

  onPhrase2Change = (value: string) => {
    this.setState({ phrase2: value })
    const finalPhrase = criplib.xorMnemonics(this.state.phrase1, value)
    this.setState({ finalPhrase: finalPhrase })
    this.handlePublicText(finalPhrase)
  }

  onFinalPhraseChange = (value: string) => {
    this.handlePublicText(value);
  }

  handlePublicText = (finalPhrase: string) => {
    console.log('final phrase: ' + finalPhrase)
    if (finalPhrase) {
      const [valueError, normalizedValue, valueLength] =
        criplib.normalizeMnemonic(finalPhrase)
      if(valueError) {
        this.clearPublicText();
        return
      }
      const publicText = criplib.deriveAddresses(normalizedValue)
      
      this.setState({ publicText: publicText })
      const that = this
      setInterval(function () {
        QRCode.toDataURL(publicText, function (err, url) {
          if (err) {
            console.log('error generation qr: ' + err)
          } else if (
            publicText == that.state.publicText &&
            that.state.publicQR != url
          ) {
            that.setState({ publicQR: url })
          }
        })
      })
    } else {
      this.clearPublicText();
      return
    }
  }

  clearPublicText = () => {
    this.setState({ publicText: '', publicQR: '' })
  }

}

$(document).ready(function () {
  const root = ReactDOM.createRoot(document.getElementById('app'))
  root.render(
    <React.StrictMode>
      <CriptoolApp />
    </React.StrictMode>
  )
})
