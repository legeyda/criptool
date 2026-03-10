const bip39 = require('bip39')
import { Buffer } from 'buffer'

/**
 * XOR two BIP-39 mnemonics by XORing their underlying entropy bytes
 * and returning a valid mnemonic (checksum preserved via entropyToMnemonic).
 */
export function xorMnemonicsByEntropy(phrase1: string, phrase2: string): string {
	try {
		const entropyHex1 = bip39.mnemonicToEntropy(phrase1)
		const entropyHex2 = bip39.mnemonicToEntropy(phrase2)
		const buf1 = Buffer.from(entropyHex1, 'hex')
		const buf2 = Buffer.from(entropyHex2, 'hex')
		if (buf1.length !== buf2.length) {
			return 'mnemonics have different entropy lengths'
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
