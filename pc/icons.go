//go:build windows

package main

import _ "embed"

//go:embed icons/on.ico
var iconOn []byte

//go:embed icons/off.ico
var iconOff []byte

//go:embed icons/err.ico
var iconErr []byte

var iconFiles = map[string][]byte{"on": iconOn, "off": iconOff, "err": iconErr}
