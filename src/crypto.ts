const bip39 = require('bip39')
import { Buffer } from 'buffer'
import * as ecc from '@bitcoinerlab/secp256k1'
const { BIP32Factory } = require('bip32')
const ethUtil = require('ethereumjs-util')
import * as bitcoinjslib from 'bitcoinjs-lib'
import { Keypair as SolanaKeypair } from '@solana/web3.js'
import * as ed25519 from 'ed25519-hd-key'

const bip32 = BIP32Factory(ecc)

export const validMnemonicLengths = [12, 15, 18, 21, 24]

export function hasStrongRandomness() {
	return 'crypto' in window && window['crypto'] !== null
}

export function isValidMnemonicLength(value: number) {
	return Number.isInteger(value) && validMnemonicLengths.includes(value);
}



export function normalizeMnemonic(value: string, requiredLength: number = 0): [string, string, number, boolean] {
	if (requiredLength > 0 && !isValidMnemonicLength(requiredLength)) {
		return ['invalid required length ' + requiredLength, '', 0, false]
	}
	if (!value) {
		return ['empty mnemonic', '', 0, false]
	}

	let resultValue = value.normalize('NFKD').trim().replace(/\s+/g, ' ')
	let resultLength = resultValue.split(' ').length
	if (!isValidMnemonicLength(resultLength)) {
		return ['wrong number of words ' + resultLength, '', 0, false]
	}
	if (requiredLength > 0 && resultLength != requiredLength) {
		return ['number of words mismatch: required ' + requiredLength + ', found ' + resultLength, '', resultLength, false]
	}
	

	let entropy
	try {
		entropy = bip39.mnemonicToEntropy(value)
	} catch (error) {
		return ['invalid mnemonic (' + error + ')', '', resultLength, false]
	}
	resultValue = bip39.entropyToMnemonic(entropy)
	resultLength = resultValue.split(' ').length
	if (!isValidMnemonicLength(resultLength)) {
		return ['wrong number of words ' + resultLength, '', 0, false]
	}
	if (requiredLength > 0 && resultLength != requiredLength) {
		return ['number of words mismatch: required ' + requiredLength + ', found ' + resultLength, '', resultLength, false]
	}	

	return ['', resultValue, resultValue.split(' ').length, true]
}



export function generateMnemonic(numWords: number): [string, string] {
	if (!isValidMnemonicLength(numWords)) {
		return ['invalid mnemonic length: ' + numWords, '']
	}
	if (!hasStrongRandomness()) {
		return ['strong randomness is not supported', '']
	}

	return ['', bip39.generateMnemonic((numWords * 32) / 3)]
}


export function deriveAddresses(mnemonic: string) {
	const root = bip39.mnemonicToSeedSync(mnemonic)
	return (
		'Bitcoin: ' + deriveBitcoinAddress(root) +
		'\nEthereum: ' + deriveEthereumAddress(root) +
		'\nTron: ' + deriveTronAddress(root) +
		'\nSolana: ' + deriveSolanaAddress(root)
	)
}

function deriveBitcoinAddress(seed: Buffer) {
	const node = bip32.fromSeed(seed).derivePath("m/84'/0'/0'/0/0")
	const { address } = bitcoinjslib.payments.p2wpkh({ pubkey: node.publicKey })
	return address
}

function deriveEthereumAddress(seed: Buffer) {
	const node = bip32.fromSeed(seed).derivePath("m/44'/60'/0'/0/0")
	var ethPubkey = ethUtil.importPublic(node.publicKey)
	var addressBuffer = ethUtil.publicToAddress(ethPubkey)
	var hexAddress = addressBuffer.toString('hex')
	var checksumAddress = ethUtil.toChecksumAddress('0x' + hexAddress)
	return ethUtil.addHexPrefix(checksumAddress)
}

function deriveTronAddress(seed: Buffer) {
	const node = bip32.fromSeed(seed).derivePath("m/44'/195'/0'/0/0")
	var ethPubkey = ethUtil.importPublic(node.publicKey)
	var addressBuffer = ethUtil.publicToAddress(ethPubkey)
	return bitcoinjslib.address.toBase58Check(addressBuffer, 0x41)
}

function deriveSolanaAddress(seed: Buffer) {
	const trustwallet = SolanaKeypair.fromSeed(
		ed25519.derivePath("m/44'/501'/0'", seed.toString('hex')).key
	).publicKey
	const solflare = SolanaKeypair.fromSeed(
		ed25519.derivePath("m/44'/501'/0'/0'", seed.toString('hex')).key
	).publicKey
	return trustwallet + ' (trustwallet), ' + solflare + ' (solflare)'
}

export function xorMnemonics(phrase1: string, phrase2: string): string {
	const [error1, normalizedPhrase1, length1] = normalizeMnemonic(phrase1)
	if (error1) {
		return 'invalid input: invalid left side: ' + error1
	}
	
	
	const [error2, normalizedPhrase2, length2] = normalizeMnemonic(phrase2)
	if (error2) {
		return 'invalid input: invalid right side: ' + error2
	}

	try {
		const entropyHex1 = bip39.mnemonicToEntropy(phrase1)
		const entropyHex2 = bip39.mnemonicToEntropy(phrase2)
		const buf1 = Buffer.from(entropyHex1, 'hex')
		const buf2 = Buffer.from(entropyHex2, 'hex')
		if (buf1.length !== buf2.length) {
			return 'mnemonics have different lengths'
		}
		const out = Buffer.alloc(buf1.length)
		for (let i = 0; i < buf1.length; i++) {
			out[i] = buf1[i] ^ buf2[i]
		}
		return bip39.entropyToMnemonic(out.toString('hex'))
	} catch (err) {
		return 'error: ' + err
	}
} 