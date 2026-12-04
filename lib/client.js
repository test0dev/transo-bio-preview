window.__ModuleLoader__.load({
	id: "@transo/transo-bio-preview",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		//#region \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __esmMin = (fn, res) => () => (fn && (res = fn(fn = 0)), res);
		var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod), cb = null), mod.exports);
		var __exportAll = (all, no_symbols) => {
			let target = {};
			for (var name in all) __defProp(target, name, {
				get: all[name],
				enumerable: true
			});
			if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
			return target;
		};
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		var __toCommonJS = (mod) => __hasOwnProp.call(mod, "module.exports") ? mod["module.exports"] : __copyProps(__defProp({}, "__esModule", { value: true }), mod);
		//#endregion
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region \0transo-node-empty
		var _transo_node_empty_exports = /* @__PURE__ */ __exportAll({ default: () => _transo_node_empty_default });
		var _transo_node_empty_default;
		var init__transo_node_empty = __esmMin((() => {
			_transo_node_empty_default = {};
		}));
		/* @license
		Papa Parse
		v5.7.0
		https://github.com/mholt/PapaParse
		License: MIT
		*/
		//#endregion
		//#region src/csv/parse.ts
		var import_papaparse = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module) => {
			(function(root, factory) {
				if (typeof define === "function" && define.amd) define([], factory);
				else if (typeof module === "object" && typeof exports !== "undefined") module.exports = factory();
				else root.Papa = factory();
			})(exports, function moduleFactory() {
				"use strict";
				var global = (function() {
					if (typeof self !== "undefined") return self;
					if (typeof window !== "undefined") return window;
					if (typeof global !== "undefined") return global;
					return {};
				})();
				function getWorkerBlob() {
					var URL = global.URL || global.webkitURL || null;
					var code = moduleFactory.toString();
					return Papa.BLOB_URL || (Papa.BLOB_URL = URL.createObjectURL(new Blob([
						"var global = (function() { if (typeof self !== 'undefined') { return self; } if (typeof window !== 'undefined') { return window; } if (typeof global !== 'undefined') { return global; } return {}; })(); global.IS_PAPA_WORKER=true; ",
						"(",
						code,
						")();"
					], { type: "text/javascript" })));
				}
				var IS_WORKER = !global.document && !!global.postMessage, IS_PAPA_WORKER = global.IS_PAPA_WORKER || false;
				var workers = {}, workerIdCounter = 0;
				var Papa = {};
				Papa.parse = CsvToJson;
				Papa.unparse = JsonToCsv;
				Papa.RECORD_SEP = String.fromCharCode(30);
				Papa.UNIT_SEP = String.fromCharCode(31);
				Papa.BYTE_ORDER_MARK = "﻿";
				Papa.BAD_DELIMITERS = [
					"\r",
					"\n",
					"\"",
					Papa.BYTE_ORDER_MARK
				];
				Papa.WORKERS_SUPPORTED = !IS_WORKER && !!global.Worker;
				Papa.NODE_STREAM_INPUT = 1;
				Papa.LocalChunkSize = 1024 * 1024 * 10;
				Papa.RemoteChunkSize = 1024 * 1024 * 5;
				Papa.DefaultDelimiter = ",";
				Papa.Parser = Parser;
				Papa.ParserHandle = ParserHandle;
				Papa.NetworkStreamer = NetworkStreamer;
				Papa.FileStreamer = FileStreamer;
				Papa.StringStreamer = StringStreamer;
				Papa.ReadableStreamStreamer = ReadableStreamStreamer;
				if (typeof PAPA_BROWSER_CONTEXT === "undefined") Papa.DuplexStreamStreamer = DuplexStreamStreamer;
				if (IS_PAPA_WORKER) global.onmessage = workerThreadReceivedMessage;
				function stripBom(string) {
					if (string.charCodeAt(0) === 65279) return string.slice(1);
					return string;
				}
				function CsvToJson(_input, _config) {
					_config = _config || {};
					var dynamicTyping = _config.dynamicTyping || false;
					if (isFunction(dynamicTyping)) {
						_config.dynamicTypingFunction = dynamicTyping;
						dynamicTyping = {};
					}
					_config.dynamicTyping = dynamicTyping;
					_config.transform = isFunction(_config.transform) ? _config.transform : false;
					if (_config.downloadTimeout !== void 0) {
						var downloadTimeout = parseInt(_config.downloadTimeout);
						if (isNaN(downloadTimeout)) throw new Error("Config downloadTimeout value (" + _config.downloadTimeout + ") not parsable by parseInt(val).");
						_config.downloadTimeout = downloadTimeout;
					}
					if (_config.worker && Papa.WORKERS_SUPPORTED) {
						var w = newWorker();
						w.userStep = _config.step;
						w.userChunk = _config.chunk;
						w.userComplete = _config.complete;
						w.userError = _config.error;
						_config.step = isFunction(_config.step);
						_config.chunk = isFunction(_config.chunk);
						_config.complete = isFunction(_config.complete);
						_config.error = isFunction(_config.error);
						delete _config.worker;
						w.postMessage({
							input: _input,
							config: _config,
							workerId: w.id
						});
						return;
					}
					var streamer = null;
					if (_input === Papa.NODE_STREAM_INPUT && typeof PAPA_BROWSER_CONTEXT === "undefined") {
						streamer = new DuplexStreamStreamer(_config);
						return streamer.getStream();
					} else if (typeof _input === "string") {
						_input = stripBom(_input);
						if (_config.download) streamer = new NetworkStreamer(_config);
						else streamer = new StringStreamer(_config);
					} else if (_input.readable === true && isFunction(_input.read) && isFunction(_input.on)) streamer = new ReadableStreamStreamer(_config);
					else if (global.File && _input instanceof File || _input instanceof Object) streamer = new FileStreamer(_config);
					return streamer.stream(_input);
				}
				function JsonToCsv(_input, _config) {
					/** whether to surround every datum with quotes */
					var _quotes = false;
					/** whether to write headers */
					var _writeHeader = true;
					/** delimiting character(s) */
					var _delimiter = ",";
					/** newline character(s) */
					var _newline = "\r\n";
					/** quote character */
					var _quoteChar = "\"";
					/** escaped quote character, either "" or <config.escapeChar>" */
					var _escapedQuote = _quoteChar + _quoteChar;
					/** whether to skip empty lines */
					var _skipEmptyLines = false;
					/** the columns (keys) we expect when we unparse objects */
					var _columns = null;
					/** whether to prevent outputting cells that can be parsed as formulae by spreadsheet software (Excel and LibreOffice) */
					var _escapeFormulae = false;
					unpackConfig();
					var quoteCharRegex = new RegExp(escapeRegExp(_quoteChar), "g");
					if (typeof _input === "string") _input = JSON.parse(_input);
					if (Array.isArray(_input)) {
						if (!_input.length || Array.isArray(_input[0])) return serialize(null, _input, _skipEmptyLines);
						else if (typeof _input[0] === "object") return serialize(_columns || Object.keys(_input[0]), _input, _skipEmptyLines);
					} else if (typeof _input === "object") {
						if (typeof _input.data === "string") _input.data = JSON.parse(_input.data);
						if (Array.isArray(_input.data)) {
							if (!_input.fields) _input.fields = _input.meta && _input.meta.fields || _columns;
							if (!_input.fields) _input.fields = Array.isArray(_input.data[0]) ? _input.fields : typeof _input.data[0] === "object" ? Object.keys(_input.data[0]) : [];
							if (!Array.isArray(_input.data[0]) && typeof _input.data[0] !== "object") _input.data = [_input.data];
						}
						return serialize(_input.fields || [], _input.data || [], _skipEmptyLines);
					}
					throw new Error("Unable to serialize unrecognized input");
					function unpackConfig() {
						if (typeof _config !== "object") return;
						if (typeof _config.delimiter === "string" && !Papa.BAD_DELIMITERS.filter(function(value) {
							return _config.delimiter.indexOf(value) !== -1;
						}).length) _delimiter = _config.delimiter;
						if (typeof _config.quotes === "boolean" || typeof _config.quotes === "function" || Array.isArray(_config.quotes)) _quotes = _config.quotes;
						if (typeof _config.skipEmptyLines === "boolean" || typeof _config.skipEmptyLines === "string") _skipEmptyLines = _config.skipEmptyLines;
						if (typeof _config.newline === "string") _newline = _config.newline;
						if (typeof _config.quoteChar === "string") {
							_quoteChar = _config.quoteChar;
							_escapedQuote = _quoteChar + _quoteChar;
						}
						if (typeof _config.header === "boolean") _writeHeader = _config.header;
						if (Array.isArray(_config.columns)) {
							if (_config.columns.length === 0) throw new Error("Option columns is empty");
							_columns = _config.columns;
						}
						if (_config.escapeChar !== void 0) _escapedQuote = _config.escapeChar + _quoteChar;
						if (_config.escapeFormulae instanceof RegExp) _escapeFormulae = _config.escapeFormulae;
						else if (typeof _config.escapeFormulae === "boolean" && _config.escapeFormulae) _escapeFormulae = /^[=+\-@\t\r].*$/;
					}
					/** The double for loop that iterates the data and writes out a CSV string including header row */
					function serialize(fields, data, skipEmptyLines) {
						var csv = "";
						if (typeof fields === "string") fields = JSON.parse(fields);
						if (typeof data === "string") data = JSON.parse(data);
						var hasHeader = Array.isArray(fields) && fields.length > 0;
						var dataKeyedByField = !Array.isArray(data[0]);
						if (hasHeader && _writeHeader) {
							for (var i = 0; i < fields.length; i++) {
								if (i > 0) csv += _delimiter;
								csv += safe(fields[i], i);
							}
							if (data.length > 0) csv += _newline;
						}
						for (var row = 0; row < data.length; row++) {
							var maxCol = hasHeader ? fields.length : data[row].length;
							var emptyLine = false;
							var nullLine = hasHeader ? Object.keys(data[row]).length === 0 : data[row].length === 0;
							if (skipEmptyLines && !hasHeader) emptyLine = skipEmptyLines === "greedy" ? data[row].join("").trim() === "" : data[row].length === 1 && data[row][0].length === 0;
							if (skipEmptyLines === "greedy" && hasHeader) {
								var line = [];
								for (var c = 0; c < maxCol; c++) {
									var cx = dataKeyedByField ? fields[c] : c;
									line.push(data[row][cx]);
								}
								emptyLine = line.join("").trim() === "";
							}
							if (!emptyLine) {
								for (var col = 0; col < maxCol; col++) {
									if (col > 0 && !nullLine) csv += _delimiter;
									var colIdx = hasHeader && dataKeyedByField ? fields[col] : col;
									csv += safe(data[row][colIdx], col);
								}
								if (row < data.length - 1 && (!skipEmptyLines || maxCol > 0 && !nullLine)) csv += _newline;
							}
						}
						return csv;
					}
					/** Encloses a value around quotes if needed (makes a value safe for CSV insertion) */
					function safe(str, col) {
						if (typeof str === "undefined" || str === null) return "";
						if (str.constructor === Date) {
							if (isNaN(str.getTime())) return "";
							return str.toISOString();
						}
						var needsQuotes = false;
						if (_escapeFormulae && typeof str === "string" && _escapeFormulae.test(str)) {
							str = "'" + str;
							needsQuotes = true;
						}
						var strValue = str.toString();
						var escapedQuoteStr = strValue.replace(quoteCharRegex, _escapedQuote);
						needsQuotes = needsQuotes || _quotes === true || typeof _quotes === "function" && _quotes(str, col) || Array.isArray(_quotes) && _quotes[col] || hasAny(escapedQuoteStr, Papa.BAD_DELIMITERS) || escapedQuoteStr.indexOf(_delimiter) > -1 || strValue.indexOf(_quoteChar) > -1 || escapedQuoteStr.charAt(0) === " " || escapedQuoteStr.charAt(escapedQuoteStr.length - 1) === " ";
						return needsQuotes ? _quoteChar + escapedQuoteStr + _quoteChar : escapedQuoteStr;
					}
					function hasAny(str, substrings) {
						for (var i = 0; i < substrings.length; i++) if (str.indexOf(substrings[i]) > -1) return true;
						return false;
					}
				}
				/** ChunkStreamer is the base prototype for various streamer implementations. */
				function ChunkStreamer(config) {
					this._handle = null;
					this._finished = false;
					this._completed = false;
					this._halted = false;
					this._input = null;
					this._baseIndex = 0;
					this._partialLine = "";
					this._rowCount = 0;
					this._start = 0;
					this._nextChunk = null;
					this.isFirstChunk = true;
					this._completeResults = {
						data: [],
						errors: [],
						meta: {}
					};
					replaceConfig.call(this, config);
					this.parseChunk = function(chunk, isFakeChunk) {
						const skipFirstNLines = parseInt(this._config.skipFirstNLines) || 0;
						if (this.isFirstChunk && skipFirstNLines > 0) {
							let _newline = this._config.newline;
							if (!_newline) {
								const quoteChar = this._config.quoteChar || "\"";
								_newline = this._handle.guessLineEndings(chunk, quoteChar);
							}
							chunk = [...chunk.split(_newline).slice(skipFirstNLines)].join(_newline);
						}
						if (this.isFirstChunk && isFunction(this._config.beforeFirstChunk)) {
							var modifiedChunk = this._config.beforeFirstChunk(chunk);
							if (modifiedChunk !== void 0) chunk = modifiedChunk;
						}
						this.isFirstChunk = false;
						this._halted = false;
						var aggregate = this._partialLine + chunk;
						this._partialLine = "";
						var results = this._handle.parse(aggregate, this._baseIndex, !this._finished);
						if (this._handle.paused() || this._handle.aborted()) {
							this._halted = true;
							return;
						}
						var lastIndex = results.meta.cursor;
						if (!this._finished) {
							this._partialLine = aggregate.substring(lastIndex - this._baseIndex);
							this._baseIndex = lastIndex;
						}
						if (results && results.data) this._rowCount += results.data.length;
						var finishedIncludingPreview = this._finished || this._config.preview && this._rowCount >= this._config.preview;
						if (IS_PAPA_WORKER) global.postMessage({
							results,
							workerId: Papa.WORKER_ID,
							finished: finishedIncludingPreview
						});
						else if (isFunction(this._config.chunk) && !isFakeChunk) {
							this._config.chunk(results, this._handle);
							if (this._handle.paused() || this._handle.aborted()) {
								this._halted = true;
								return;
							}
							results = void 0;
							this._completeResults = void 0;
						}
						if (!this._config.step && !this._config.chunk) {
							this._completeResults.data = this._completeResults.data.concat(results.data);
							this._completeResults.errors = this._completeResults.errors.concat(results.errors);
							this._completeResults.meta = results.meta;
						}
						if (!this._completed && finishedIncludingPreview && isFunction(this._config.complete) && (!results || !results.meta.aborted)) {
							this._config.complete(this._completeResults, this._input);
							this._completed = true;
						}
						if (!finishedIncludingPreview && (!results || !results.meta.paused)) this._nextChunk();
						return results;
					};
					this._sendError = function(error) {
						if (isFunction(this._config.error)) this._config.error(error);
						else if (IS_PAPA_WORKER && this._config.error) global.postMessage({
							workerId: Papa.WORKER_ID,
							error,
							finished: false
						});
					};
					function replaceConfig(config) {
						var configCopy = copy(config);
						configCopy.chunkSize = parseInt(configCopy.chunkSize);
						if (!config.step && !config.chunk) configCopy.chunkSize = null;
						this._handle = new ParserHandle(configCopy);
						this._handle.streamer = this;
						this._config = configCopy;
					}
				}
				function NetworkStreamer(config) {
					config = config || {};
					if (!config.chunkSize) config.chunkSize = Papa.RemoteChunkSize;
					ChunkStreamer.call(this, config);
					var xhr;
					if (IS_WORKER) this._nextChunk = function() {
						this._readChunk();
						this._chunkLoaded();
					};
					else this._nextChunk = function() {
						this._readChunk();
					};
					this.stream = function(url) {
						this._input = url;
						this._nextChunk();
					};
					this._readChunk = function() {
						if (this._finished) {
							this._chunkLoaded();
							return;
						}
						xhr = new XMLHttpRequest();
						if (this._config.withCredentials) xhr.withCredentials = this._config.withCredentials;
						if (!IS_WORKER) {
							xhr.onload = bindFunction(this._chunkLoaded, this);
							xhr.onerror = bindFunction(this._chunkError, this);
						}
						xhr.ontimeout = bindFunction(this._chunkTimeout, this);
						xhr.open(this._config.downloadRequestBody ? "POST" : "GET", this._input, !IS_WORKER);
						if (this._config.downloadTimeout && !IS_WORKER) xhr.timeout = this._config.downloadTimeout;
						if (this._config.downloadRequestHeaders) {
							var headers = this._config.downloadRequestHeaders;
							for (var headerName in headers) xhr.setRequestHeader(headerName, headers[headerName]);
						}
						if (this._config.chunkSize) {
							var end = this._start + this._config.chunkSize - 1;
							xhr.setRequestHeader("Range", "bytes=" + this._start + "-" + end);
						}
						try {
							xhr.send(this._config.downloadRequestBody);
						} catch (err) {
							this._chunkError(err.message);
						}
						if (IS_WORKER && xhr.status === 0) this._chunkError();
					};
					this._chunkLoaded = function() {
						if (xhr.readyState !== 4) return;
						if (xhr.status < 200 || xhr.status >= 400) {
							this._chunkError();
							return;
						}
						this._start += this._config.chunkSize ? this._config.chunkSize : xhr.responseText.length;
						this._finished = !this._config.chunkSize || this._start >= getFileSize(xhr);
						this.parseChunk(xhr.responseText);
					};
					this._chunkError = function(errorMessage) {
						var errorText = xhr.statusText || errorMessage;
						this._sendError(new Error(errorText));
					};
					this._chunkTimeout = function() {
						this._chunkError("Request timed out after " + this._config.downloadTimeout + "ms");
					};
					function getFileSize(xhr) {
						var contentRange = xhr.getResponseHeader("Content-Range");
						if (contentRange === null) return -1;
						return parseInt(contentRange.substring(contentRange.lastIndexOf("/") + 1));
					}
				}
				NetworkStreamer.prototype = Object.create(ChunkStreamer.prototype);
				NetworkStreamer.prototype.constructor = NetworkStreamer;
				function FileStreamer(config) {
					config = config || {};
					if (!config.chunkSize) config.chunkSize = Papa.LocalChunkSize;
					ChunkStreamer.call(this, config);
					var reader, slice;
					var usingAsyncReader = typeof FileReader !== "undefined";
					this.stream = function(file) {
						this._input = file;
						slice = file.slice || file.webkitSlice || file.mozSlice;
						if (usingAsyncReader) {
							reader = new FileReader();
							reader.onload = bindFunction(this._chunkLoaded, this);
							reader.onerror = bindFunction(this._chunkError, this);
						} else reader = new FileReaderSync();
						this._nextChunk();
					};
					this._nextChunk = function() {
						if (!this._finished && (!this._config.preview || this._rowCount < this._config.preview)) this._readChunk();
					};
					this._readChunk = function() {
						var input = this._input;
						if (this._config.chunkSize) {
							var end = Math.min(this._start + this._config.chunkSize, this._input.size);
							input = slice.call(input, this._start, end);
						}
						var txt = reader.readAsText(input, this._config.encoding);
						if (!usingAsyncReader) this._chunkLoaded({ target: { result: txt } });
					};
					this._chunkLoaded = function(event) {
						this._start += this._config.chunkSize;
						this._finished = !this._config.chunkSize || this._start >= this._input.size;
						this.parseChunk(event.target.result);
					};
					this._chunkError = function() {
						this._sendError(reader.error);
					};
				}
				FileStreamer.prototype = Object.create(ChunkStreamer.prototype);
				FileStreamer.prototype.constructor = FileStreamer;
				function StringStreamer(config) {
					config = config || {};
					ChunkStreamer.call(this, config);
					var remaining;
					this.stream = function(s) {
						remaining = s;
						return this._nextChunk();
					};
					this._nextChunk = function() {
						if (this._finished) return;
						var size = this._config.chunkSize;
						var chunk;
						if (size) {
							chunk = remaining.substring(0, size);
							remaining = remaining.substring(size);
						} else {
							chunk = remaining;
							remaining = "";
						}
						this._finished = !remaining;
						return this.parseChunk(chunk);
					};
				}
				StringStreamer.prototype = Object.create(StringStreamer.prototype);
				StringStreamer.prototype.constructor = StringStreamer;
				function ReadableStreamStreamer(config) {
					config = config || {};
					ChunkStreamer.call(this, config);
					var queue = [];
					var parseOnData = true;
					var streamHasEnded = false;
					this.pause = function() {
						ChunkStreamer.prototype.pause.apply(this, arguments);
						this._input.pause();
					};
					this.resume = function() {
						ChunkStreamer.prototype.resume.apply(this, arguments);
						this._input.resume();
					};
					this.stream = function(stream) {
						this._input = stream;
						this._input.on("data", this._streamData);
						this._input.on("end", this._streamEnd);
						this._input.on("error", this._streamError);
					};
					this._checkIsFinished = function() {
						if (streamHasEnded && queue.length === 1) this._finished = true;
					};
					this._nextChunk = function() {
						this._checkIsFinished();
						if (queue.length) this.parseChunk(queue.shift());
						else parseOnData = true;
					};
					this._streamData = bindFunction(function(chunk) {
						try {
							queue.push(typeof chunk === "string" ? chunk : chunk.toString(this._config.encoding));
							if (parseOnData) {
								parseOnData = false;
								this._checkIsFinished();
								this.parseChunk(queue.shift());
							}
						} catch (error) {
							this._streamError(error);
						}
					}, this);
					this._streamError = bindFunction(function(error) {
						this._streamCleanUp();
						this._sendError(error);
					}, this);
					this._streamEnd = bindFunction(function() {
						this._streamCleanUp();
						streamHasEnded = true;
						this._streamData("");
					}, this);
					this._streamCleanUp = bindFunction(function() {
						this._input.removeListener("data", this._streamData);
						this._input.removeListener("end", this._streamEnd);
						this._input.removeListener("error", this._streamError);
					}, this);
				}
				ReadableStreamStreamer.prototype = Object.create(ChunkStreamer.prototype);
				ReadableStreamStreamer.prototype.constructor = ReadableStreamStreamer;
				function DuplexStreamStreamer(_config) {
					var Duplex = (init__transo_node_empty(), __toCommonJS(_transo_node_empty_exports)).Duplex;
					var config = copy(_config);
					var parseOnWrite = true;
					var writeStreamHasFinished = false;
					var parseCallbackQueue = [];
					var stream = null;
					this._onCsvData = function(results) {
						var data = results.data;
						if (!stream.push(data) && !this._handle.paused()) this._handle.pause();
					};
					this._onCsvComplete = function() {
						stream.push(null);
					};
					config.step = bindFunction(this._onCsvData, this);
					config.complete = bindFunction(this._onCsvComplete, this);
					ChunkStreamer.call(this, config);
					this._nextChunk = function() {
						if (writeStreamHasFinished && parseCallbackQueue.length === 1) this._finished = true;
						if (parseCallbackQueue.length) parseCallbackQueue.shift()();
						else parseOnWrite = true;
					};
					this._addToParseQueue = function(chunk, callback) {
						parseCallbackQueue.push(bindFunction(function() {
							this.parseChunk(typeof chunk === "string" ? chunk : chunk.toString(config.encoding));
							if (isFunction(callback)) return callback();
						}, this));
						if (parseOnWrite) {
							parseOnWrite = false;
							this._nextChunk();
						}
					};
					this._onRead = function() {
						if (this._handle.paused()) this._handle.resume();
					};
					this._onWrite = function(chunk, encoding, callback) {
						this._addToParseQueue(chunk, callback);
					};
					this._onWriteComplete = function() {
						writeStreamHasFinished = true;
						this._addToParseQueue("");
					};
					this.getStream = function() {
						return stream;
					};
					stream = new Duplex({
						readableObjectMode: true,
						decodeStrings: false,
						read: bindFunction(this._onRead, this),
						write: bindFunction(this._onWrite, this)
					});
					stream.once("finish", bindFunction(this._onWriteComplete, this));
				}
				if (typeof PAPA_BROWSER_CONTEXT === "undefined") {
					DuplexStreamStreamer.prototype = Object.create(ChunkStreamer.prototype);
					DuplexStreamStreamer.prototype.constructor = DuplexStreamStreamer;
				}
				function ParserHandle(_config) {
					var MAX_FLOAT = Math.pow(2, 53);
					var MIN_FLOAT = -MAX_FLOAT;
					var FLOAT = /^\s*-?(\d+\.?|\.\d+|\d+\.\d+)([eE][-+]?\d+)?\s*$/;
					var ISO_DATE = /^((\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z))|(\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d([+-][0-2]\d:[0-5]\d|Z)))$/;
					var self = this;
					var _stepCounter = 0;
					var _rowCounter = 0;
					var _input;
					var _parser;
					var _paused = false;
					var _aborted = false;
					var _delimiterError;
					var _fields = [];
					var _results = {
						data: [],
						errors: [],
						meta: {}
					};
					if (isFunction(_config.step)) {
						var userStep = _config.step;
						_config.step = function(results) {
							_results = results;
							if (needsHeaderRow()) processResults();
							else {
								processResults();
								if (_results.data.length === 0) return;
								_stepCounter += results.data.length;
								if (_config.preview && _stepCounter > _config.preview) _parser.abort();
								else {
									_results.data = _results.data[0];
									userStep(_results, self);
								}
							}
						};
					}
					/**
					* Parses input. Most users won't need, and shouldn't mess with, the baseIndex
					* and ignoreLastRow parameters. They are used by streamers (wrapper functions)
					* when an input comes in multiple chunks, like from a file.
					*/
					this.parse = function(input, baseIndex, ignoreLastRow) {
						var quoteChar = _config.quoteChar || "\"";
						if (!_config.newline) _config.newline = this.guessLineEndings(input, quoteChar);
						_delimiterError = false;
						if (!_config.delimiter) {
							var delimGuess = guessDelimiter(input, _config.newline, _config.skipEmptyLines, _config.comments, _config.delimitersToGuess);
							if (delimGuess.successful) _config.delimiter = delimGuess.bestDelimiter;
							else {
								_delimiterError = true;
								_config.delimiter = Papa.DefaultDelimiter;
							}
							_results.meta.delimiter = _config.delimiter;
						} else if (isFunction(_config.delimiter)) {
							_config.delimiter = _config.delimiter(input);
							_results.meta.delimiter = _config.delimiter;
						}
						var parserConfig = copy(_config);
						parserConfig.header = needsHeaderRow();
						if (_config.preview && _config.header) parserConfig.preview++;
						_input = input;
						_parser = new Parser(parserConfig);
						_results = _parser.parse(_input, baseIndex, ignoreLastRow);
						processResults();
						return _paused ? { meta: { paused: true } } : _results || { meta: { paused: false } };
					};
					this.paused = function() {
						return _paused;
					};
					this.pause = function() {
						_paused = true;
						_parser.abort();
						_input = isFunction(_config.chunk) ? "" : _input.substring(_parser.getCharIndex());
					};
					this.resume = function() {
						if (self.streamer._halted) {
							_paused = false;
							self.streamer.parseChunk(_input, true);
						} else setTimeout(self.resume, 3);
					};
					this.aborted = function() {
						return _aborted;
					};
					this.abort = function() {
						_aborted = true;
						_parser.abort();
						_results.meta.aborted = true;
						if (isFunction(_config.complete)) _config.complete(_results);
						_input = "";
					};
					this.guessLineEndings = function(input, quoteChar) {
						input = input.substring(0, 1024 * 1024);
						var re = new RegExp(escapeRegExp(quoteChar) + "([^]*?)" + escapeRegExp(quoteChar), "gm");
						input = input.replace(re, "");
						var r = input.split("\r");
						var n = input.split("\n");
						var nAppearsFirst = n.length > 1 && n[0].length < r[0].length;
						if (r.length === 1 || nAppearsFirst) return "\n";
						var numWithN = 0;
						for (var i = 0; i < r.length; i++) if (r[i][0] === "\n") numWithN++;
						return numWithN >= r.length / 2 ? "\r\n" : "\r";
					};
					function testEmptyLine(s) {
						return _config.skipEmptyLines === "greedy" ? s.join("").trim() === "" : s.length === 1 && s[0].length === 0;
					}
					function testFloat(s) {
						if (FLOAT.test(s)) {
							var floatValue = parseFloat(s);
							if (floatValue > MIN_FLOAT && floatValue < MAX_FLOAT) return true;
						}
						return false;
					}
					function processResults() {
						if (_results && _delimiterError) {
							addError("Delimiter", "UndetectableDelimiter", "Unable to auto-detect delimiting character; defaulted to '" + Papa.DefaultDelimiter + "'");
							_delimiterError = false;
						}
						if (_config.skipEmptyLines) _results.data = _results.data.filter(function(d) {
							return !testEmptyLine(d);
						});
						if (needsHeaderRow()) fillHeaderFields();
						return applyHeaderAndDynamicTypingAndTransformation();
					}
					function needsHeaderRow() {
						return _config.header && _fields.length === 0;
					}
					function fillHeaderFields() {
						if (!_results) return;
						function addHeader(header) {
							_fields.push(header);
						}
						if (Array.isArray(_results.data[0])) {
							for (var i = 0; needsHeaderRow() && i < _results.data.length; i++) _results.data[i].forEach(addHeader);
							_results.data.splice(0, 1);
						} else _results.data.forEach(addHeader);
					}
					function shouldApplyDynamicTyping(field) {
						if (_config.dynamicTypingFunction && _config.dynamicTyping[field] === void 0) _config.dynamicTyping[field] = _config.dynamicTypingFunction(field);
						return (_config.dynamicTyping[field] || _config.dynamicTyping) === true;
					}
					function parseDynamic(field, value) {
						if (shouldApplyDynamicTyping(field)) if (value === "true" || value === "TRUE") return true;
						else if (value === "false" || value === "FALSE") return false;
						else if (testFloat(value)) return parseFloat(value);
						else if (ISO_DATE.test(value)) return new Date(value);
						else return value === "" ? null : value;
						return value;
					}
					function applyHeaderAndDynamicTypingAndTransformation() {
						if (!_results || !_config.header && !_config.dynamicTyping && !_config.transform) return _results;
						function processRow(rowSource, i) {
							var row = _config.header ? {} : [];
							var j;
							for (j = 0; j < rowSource.length; j++) {
								var field = j;
								var value = rowSource[j];
								if (_config.header) field = j >= _fields.length ? "__parsed_extra" : _fields[j];
								if (_config.transform) value = _config.transform(value, field);
								value = parseDynamic(field, value);
								if (field === "__parsed_extra") {
									row[field] = row[field] || [];
									row[field].push(value);
								} else row[field] = value;
							}
							if (_config.header) {
								if (j > _fields.length) addError("FieldMismatch", "TooManyFields", "Too many fields: expected " + _fields.length + " fields but parsed " + j, _rowCounter + i);
								else if (j < _fields.length) addError("FieldMismatch", "TooFewFields", "Too few fields: expected " + _fields.length + " fields but parsed " + j, _rowCounter + i);
							}
							return row;
						}
						var incrementBy = 1;
						if (!_results.data.length || Array.isArray(_results.data[0])) {
							_results.data = _results.data.map(processRow);
							incrementBy = _results.data.length;
						} else _results.data = processRow(_results.data, 0);
						if (_config.header && _results.meta) _results.meta.fields = _fields;
						_rowCounter += incrementBy;
						return _results;
					}
					function guessDelimiter(input, newline, skipEmptyLines, comments, delimitersToGuess) {
						var bestDelim, bestDelta, fieldCountPrevRow, maxFieldCount;
						delimitersToGuess = delimitersToGuess || [
							",",
							"	",
							"|",
							";",
							Papa.RECORD_SEP,
							Papa.UNIT_SEP
						];
						for (var i = 0; i < delimitersToGuess.length; i++) {
							var delim = delimitersToGuess[i];
							var delta = 0, avgFieldCount = 0, emptyLinesCount = 0;
							fieldCountPrevRow = void 0;
							var preview = new Parser({
								comments,
								delimiter: delim,
								newline,
								preview: 10
							}).parse(input);
							for (var j = 0; j < preview.data.length; j++) {
								if (skipEmptyLines && testEmptyLine(preview.data[j])) {
									emptyLinesCount++;
									continue;
								}
								var fieldCount = preview.data[j].length;
								avgFieldCount += fieldCount;
								if (typeof fieldCountPrevRow === "undefined") {
									fieldCountPrevRow = fieldCount;
									continue;
								} else if (fieldCount > 0) {
									delta += Math.abs(fieldCount - fieldCountPrevRow);
									fieldCountPrevRow = fieldCount;
								}
							}
							if (preview.data.length > 0) avgFieldCount /= preview.data.length - emptyLinesCount;
							if (avgFieldCount > 1.99 && (typeof bestDelta === "undefined" || delta < bestDelta || delta === bestDelta && avgFieldCount > maxFieldCount)) {
								bestDelta = delta;
								bestDelim = delim;
								maxFieldCount = avgFieldCount;
							}
						}
						_config.delimiter = bestDelim;
						return {
							successful: !!bestDelim,
							bestDelimiter: bestDelim
						};
					}
					function addError(type, code, msg, row) {
						var error = {
							type,
							code,
							message: msg
						};
						if (row !== void 0) error.row = row;
						_results.errors.push(error);
					}
				}
				/** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_Expressions */
				function escapeRegExp(string) {
					return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
				}
				/** The core parser implements speedy and correct CSV parsing */
				function Parser(config) {
					config = config || {};
					var delim = config.delimiter;
					var newline = config.newline;
					var comments = config.comments;
					var step = config.step;
					var preview = config.preview;
					var fastMode = config.fastMode;
					var quoteChar;
					var renamedHeaders = null;
					var headerParsed = false;
					if (config.quoteChar === void 0 || config.quoteChar === null) quoteChar = "\"";
					else quoteChar = config.quoteChar;
					var escapeChar = quoteChar;
					if (config.escapeChar !== void 0) escapeChar = config.escapeChar;
					if (typeof delim !== "string" || Papa.BAD_DELIMITERS.indexOf(delim) > -1) delim = ",";
					if (comments === delim) throw new Error("Comment character same as delimiter");
					else if (comments === true) comments = "#";
					else if (typeof comments !== "string" || Papa.BAD_DELIMITERS.indexOf(comments) > -1) comments = false;
					if (newline !== "\n" && newline !== "\r" && newline !== "\r\n") newline = "\n";
					var cursor = 0;
					var aborted = false;
					this.parse = function(input, baseIndex, ignoreLastRow) {
						if (typeof input !== "string") throw new Error("Input must be a string");
						var inputLen = input.length, delimLen = delim.length, newlineLen = newline.length, commentsLen = comments.length;
						var stepIsFunction = isFunction(step);
						cursor = 0;
						var data = [], errors = [], row = [], lastCursor = 0;
						if (!input) return returnable();
						if (fastMode || fastMode !== false && input.indexOf(quoteChar) === -1) {
							var rows = input.split(newline);
							for (var i = 0; i < rows.length; i++) {
								row = rows[i];
								cursor += row.length;
								if (i !== rows.length - 1) cursor += newline.length;
								else if (ignoreLastRow) return returnable();
								if (comments && row.substring(0, commentsLen) === comments) continue;
								if (stepIsFunction) {
									data = [];
									pushRow(row.split(delim));
									doStep();
									if (aborted) return returnable();
								} else pushRow(row.split(delim));
								if (preview && i >= preview) {
									data = data.slice(0, preview);
									return returnable(true);
								}
							}
							return returnable();
						}
						var nextDelim = input.indexOf(delim, cursor);
						var nextNewline = input.indexOf(newline, cursor);
						var quoteCharRegex = new RegExp(escapeRegExp(escapeChar) + escapeRegExp(quoteChar), "g");
						var quoteSearch = input.indexOf(quoteChar, cursor);
						for (;;) {
							if (input[cursor] === quoteChar) {
								quoteSearch = cursor;
								cursor++;
								for (;;) {
									quoteSearch = input.indexOf(quoteChar, quoteSearch + 1);
									if (quoteSearch === -1) {
										if (!ignoreLastRow) errors.push({
											type: "Quotes",
											code: "MissingQuotes",
											message: "Quoted field unterminated",
											row: data.length,
											index: cursor
										});
										return finish();
									}
									if (quoteSearch === inputLen - 1) return finish(input.substring(cursor, quoteSearch).replace(quoteCharRegex, quoteChar));
									if (quoteChar === escapeChar && input[quoteSearch + 1] === escapeChar) {
										quoteSearch++;
										continue;
									}
									if (quoteChar !== escapeChar && quoteSearch !== 0 && input[quoteSearch - 1] === escapeChar) continue;
									if (nextDelim !== -1 && nextDelim < quoteSearch + 1) nextDelim = input.indexOf(delim, quoteSearch + 1);
									if (nextNewline !== -1 && nextNewline < quoteSearch + 1) nextNewline = input.indexOf(newline, quoteSearch + 1);
									var spacesBetweenQuoteAndDelimiter = extraSpaces(nextNewline === -1 ? nextDelim : Math.min(nextDelim, nextNewline));
									if (input.substr(quoteSearch + 1 + spacesBetweenQuoteAndDelimiter, delimLen) === delim) {
										row.push(input.substring(cursor, quoteSearch).replace(quoteCharRegex, quoteChar));
										cursor = quoteSearch + 1 + spacesBetweenQuoteAndDelimiter + delimLen;
										if (input[quoteSearch + 1 + spacesBetweenQuoteAndDelimiter + delimLen] !== quoteChar) quoteSearch = input.indexOf(quoteChar, cursor);
										nextDelim = input.indexOf(delim, cursor);
										nextNewline = input.indexOf(newline, cursor);
										break;
									}
									var spacesBetweenQuoteAndNewLine = extraSpaces(nextNewline);
									if (input.substring(quoteSearch + 1 + spacesBetweenQuoteAndNewLine, quoteSearch + 1 + spacesBetweenQuoteAndNewLine + newlineLen) === newline) {
										row.push(input.substring(cursor, quoteSearch).replace(quoteCharRegex, quoteChar));
										saveRow(quoteSearch + 1 + spacesBetweenQuoteAndNewLine + newlineLen);
										nextDelim = input.indexOf(delim, cursor);
										quoteSearch = input.indexOf(quoteChar, cursor);
										if (stepIsFunction) {
											doStep();
											if (aborted) return returnable();
										}
										if (preview && data.length >= preview) return returnable(true);
										break;
									}
									errors.push({
										type: "Quotes",
										code: "InvalidQuotes",
										message: "Trailing quote on quoted field is malformed",
										row: data.length,
										index: cursor
									});
									quoteSearch++;
								}
								continue;
							}
							if (comments && row.length === 0 && input.substring(cursor, cursor + commentsLen) === comments) {
								if (nextNewline === -1) return returnable();
								cursor = nextNewline + newlineLen;
								nextNewline = input.indexOf(newline, cursor);
								nextDelim = input.indexOf(delim, cursor);
								continue;
							}
							if (nextDelim !== -1 && (nextDelim < nextNewline || nextNewline === -1)) {
								row.push(input.substring(cursor, nextDelim));
								cursor = nextDelim + delimLen;
								nextDelim = input.indexOf(delim, cursor);
								continue;
							}
							if (nextNewline !== -1) {
								row.push(input.substring(cursor, nextNewline));
								saveRow(nextNewline + newlineLen);
								if (stepIsFunction) {
									doStep();
									if (aborted) return returnable();
								}
								if (preview && data.length >= preview) return returnable(true);
								continue;
							}
							break;
						}
						return finish();
						function pushRow(row) {
							data.push(row);
							lastCursor = cursor;
						}
						/**
						* checks if there are extra spaces after closing quote and given index without any text
						* if Yes, returns the number of spaces
						*/
						function extraSpaces(index) {
							var spaceLength = 0;
							if (index !== -1) {
								var textBetweenClosingQuoteAndIndex = input.substring(quoteSearch + 1, index);
								if (textBetweenClosingQuoteAndIndex && textBetweenClosingQuoteAndIndex.trim() === "") spaceLength = textBetweenClosingQuoteAndIndex.length;
							}
							return spaceLength;
						}
						/**
						* Appends the remaining input from cursor to the end into
						* row, saves the row, calls step, and returns the results.
						*/
						function finish(value) {
							if (ignoreLastRow) return returnable();
							if (typeof value === "undefined") value = input.substring(cursor);
							row.push(value);
							cursor = inputLen;
							pushRow(row);
							if (stepIsFunction) doStep();
							return returnable();
						}
						/**
						* Appends the current row to the results. It sets the cursor
						* to newCursor and finds the nextNewline. The caller should
						* take care to execute user's step function and check for
						* preview and end parsing if necessary.
						*/
						function saveRow(newCursor) {
							cursor = newCursor;
							pushRow(row);
							row = [];
							nextNewline = input.indexOf(newline, cursor);
						}
						/** Returns an object with the results, errors, and meta. */
						function returnable(stopped) {
							if (config.header && !baseIndex && data.length && !headerParsed) {
								const result = data[0];
								const headerCount = Object.create(null);
								const usedHeaders = new Set(result);
								let duplicateHeaders = false;
								for (let i = 0; i < result.length; i++) {
									let header = stripBom(result[i]);
									if (isFunction(config.transformHeader)) header = config.transformHeader(header, i);
									if (!headerCount[header]) {
										headerCount[header] = 1;
										result[i] = header;
									} else {
										let newHeader;
										let suffixCount = headerCount[header];
										do {
											newHeader = `${header}_${suffixCount}`;
											suffixCount++;
										} while (usedHeaders.has(newHeader));
										usedHeaders.add(newHeader);
										result[i] = newHeader;
										headerCount[header]++;
										duplicateHeaders = true;
										if (renamedHeaders === null) renamedHeaders = {};
										renamedHeaders[newHeader] = header;
									}
									usedHeaders.add(header);
								}
								if (duplicateHeaders) console.warn("Duplicate headers found and renamed.");
								headerParsed = true;
							}
							return {
								data,
								errors,
								meta: {
									delimiter: delim,
									linebreak: newline,
									aborted,
									truncated: !!stopped,
									cursor: lastCursor + (baseIndex || 0),
									renamedHeaders
								}
							};
						}
						/** Executes the user's step function and resets data & errors. */
						function doStep() {
							step(returnable());
							data = [];
							errors = [];
						}
					};
					/** Sets the abort flag */
					this.abort = function() {
						aborted = true;
					};
					/** Gets the cursor position */
					this.getCharIndex = function() {
						return cursor;
					};
				}
				function newWorker() {
					if (!Papa.WORKERS_SUPPORTED) return false;
					var workerUrl = getWorkerBlob();
					var w = new global.Worker(workerUrl);
					w.onmessage = mainThreadReceivedMessage;
					w.id = workerIdCounter++;
					workers[w.id] = w;
					return w;
				}
				/** Callback when main thread receives a message */
				function mainThreadReceivedMessage(e) {
					var msg = e.data;
					var worker = workers[msg.workerId];
					var aborted = false;
					if (msg.error) worker.userError(msg.error, msg.file);
					else if (msg.results && msg.results.data) {
						var abort = function() {
							aborted = true;
							completeWorker(msg.workerId, {
								data: [],
								errors: [],
								meta: { aborted: true }
							});
						};
						var handle = {
							abort,
							pause: notImplemented,
							resume: notImplemented
						};
						if (isFunction(worker.userStep)) {
							for (var i = 0; i < msg.results.data.length; i++) {
								worker.userStep({
									data: msg.results.data[i],
									errors: msg.results.errors,
									meta: msg.results.meta
								}, handle);
								if (aborted) break;
							}
							delete msg.results;
						} else if (isFunction(worker.userChunk)) {
							worker.userChunk(msg.results, handle, msg.file);
							delete msg.results;
						}
					}
					if (msg.finished && !aborted) completeWorker(msg.workerId, msg.results);
				}
				function completeWorker(workerId, results) {
					var worker = workers[workerId];
					if (isFunction(worker.userComplete)) worker.userComplete(results);
					worker.terminate();
					delete workers[workerId];
				}
				function notImplemented() {
					throw new Error("Not implemented.");
				}
				/** Callback when worker thread receives a message */
				function workerThreadReceivedMessage(e) {
					var msg = e.data;
					if (typeof Papa.WORKER_ID === "undefined" && msg) Papa.WORKER_ID = msg.workerId;
					if (typeof msg.input === "string") global.postMessage({
						workerId: Papa.WORKER_ID,
						results: Papa.parse(msg.input, msg.config),
						finished: true
					});
					else if (global.File && msg.input instanceof File || msg.input instanceof Object) {
						var results = Papa.parse(msg.input, msg.config);
						if (results) global.postMessage({
							workerId: Papa.WORKER_ID,
							results,
							finished: true
						});
					}
				}
				/** Makes a deep copy of an array or object (mostly) */
				function copy(obj) {
					if (typeof obj !== "object" || obj === null) return obj;
					var cpy = Array.isArray(obj) ? [] : {};
					for (var key in obj) cpy[key] = copy(obj[key]);
					return cpy;
				}
				function bindFunction(f, self) {
					return function() {
						f.apply(self, arguments);
					};
				}
				function isFunction(func) {
					return typeof func === "function";
				}
				return Papa;
			});
		})))(), 1);
		const MAX_BYTES = 25 * 1024 * 1024;
		const MAX_ROWS = 1e5;
		const MAX_COLUMNS = 256;
		const STRUCTURE_HEADER = /(^|[_\s-])smiles$/u;
		/**
		* Parse a CSV without truncating its values.
		* @param text - Complete CSV file contents.
		* @returns Original headers and cells with all trimmed, case-insensitive SMILES suffix headers, or a parsing failure.
		*/
		function parseCsv(text) {
			if (text.length === 0) return { kind: "empty" };
			if (new TextEncoder().encode(text).length > MAX_BYTES) return { kind: "too-large" };
			const result = import_papaparse.default.parse(text, { delimiter: "," });
			if (/\r?\n$/u.test(text) && result.data.at(-1)?.length === 1 && result.data.at(-1)?.[0] === "") result.data.pop();
			if (result.errors.length > 0) return { kind: "invalid" };
			const [headers, ...rows] = result.data;
			if (headers === void 0) return { kind: "empty" };
			if (headers.length > MAX_COLUMNS || rows.length > MAX_ROWS) return { kind: "too-large" };
			if (rows.some((row) => row.length !== headers.length)) return { kind: "invalid" };
			return {
				kind: "ok",
				headers,
				rows,
				smilesColumns: headers.flatMap((header, index) => STRUCTURE_HEADER.test(header.trim().toLowerCase()) ? [index] : [])
			};
		}
		/**
		* Recognize a structure column from the CSV header without parsing every row.
		* @param text - Complete CSV file contents.
		* @returns Whether the first record contains a recognized SMILES header; row validation belongs to parseCsv.
		*/
		function hasSmilesColumn(text) {
			return (import_papaparse.default.parse(text, {
				delimiter: ",",
				preview: 1
			}).data[0] ?? []).some((header) => STRUCTURE_HEADER.test(header.trim().toLowerCase()));
		}
		//#endregion
		//#region src/csv/interactions.ts
		const REQUIRED = [
			"structure",
			"chain",
			"residue",
			"interaction",
			"atom_pair",
			"distance_a"
		];
		/**
		* Recognize the interaction schema without inferring coordinates or interaction classes.
		* @param parsed - Validated CSV cells; headers and original cell values remain untouched.
		* @returns Groups in CSV order, or no groups when the schema or all accession prefixes are unrecognized.
		*/
		function interactionStructures(parsed) {
			if (parsed.kind !== "ok") return [];
			const headers = parsed.headers.map((header) => header.trim().toLowerCase());
			if (!REQUIRED.every((header) => headers.filter((value) => value === header).length === 1)) return [];
			const structureColumn = headers.indexOf("structure");
			const chainColumn = headers.indexOf("chain");
			const residueColumn = headers.indexOf("residue");
			const groups = /* @__PURE__ */ new Map();
			for (const row of parsed.rows) {
				const name = row[structureColumn] ?? "";
				const match = /^([1-9][a-z0-9]{3})(?:$|[_\s-])/iu.exec(name.trim());
				if (match?.[1] === void 0) continue;
				const accession = match[1].toUpperCase();
				let group = groups.get(name);
				if (group === void 0) {
					group = {
						accession,
						name,
						rows: [],
						residues: []
					};
					groups.set(name, group);
				}
				group.rows.push(row);
				const residue = /^([a-z]{3})(-?\d+)([a-z]?)$/iu.exec(row[residueColumn]?.trim() ?? "");
				if (residue === null) continue;
				const selection = {
					chain: row[chainColumn]?.trim() ?? "",
					resi: Number(residue[2]),
					resn: residue[1]?.toUpperCase() ?? "",
					icode: residue[3]?.toUpperCase() ?? ""
				};
				if (!group.residues.some((value) => value.chain === selection.chain && value.resi === selection.resi && value.icode === selection.icode && value.resn === selection.resn)) group.residues.push(selection);
			}
			return [...groups.values()];
		}
		//#endregion
		//#region src/protein/formats.ts
		/** Resolve the final filename extension without treating a gzip wrapper as coordinate data. */
		function proteinFormat(fileName) {
			const extension = fileName.split(".").at(-1)?.toLowerCase();
			if (extension === "pdb" || extension === "ent") return "pdb";
			if (extension === "cif" || extension === "mmcif") return "cif";
			if (extension === "xml") return "xml";
		}
		/** Match protein XML without claiming unrelated XML files in the document registry. */
		function isPdbml(text) {
			if (!/<(?:[\w.-]+:)?datablock(?:\s|>)/u.test(text) || /<!DOCTYPE/iu.test(text)) return false;
			const document = new DOMParser().parseFromString(text, "application/xml");
			const root = document.documentElement;
			if (document.getElementsByTagNameNS("*", "parsererror").length > 0 || root.localName !== "datablock") return false;
			return /^https?:\/\/pdbml\.pdb\.org\/schema\/pdbx-/u.test(root.namespaceURI ?? "") || document.getElementsByTagNameNS("*", "atom_siteCategory").length > 0;
		}
		//#endregion
		//#region src/locale.ts
		/** English labels shared by standalone examples and the DSH adapter. */
		const en = {
			moleculeTitle: "Molecules",
			proteinTitle: "Protein structure",
			markdownTitle: "Markdown editor",
			markdownEditor: "Markdown editor",
			bodyText: "Body text",
			heading1: "Heading 1",
			heading2: "Heading 2",
			heading3: "Heading 3",
			bold: "Bold",
			italic: "Italic",
			strike: "Strikethrough",
			bulletList: "Bullet list",
			numberedList: "Numbered list",
			checklist: "Checklist",
			markdownLink: "Link",
			markdownImage: "Add image",
			moreBlocks: "More blocks",
			quote: "Quote",
			codeBlock: "Code block",
			horizontalRule: "Horizontal rule",
			markdownImageCount: "Select up to {count} images at a time.",
			markdownImageType: "Select an image file.",
			markdownImageSize: "Each image must be {size} MB or smaller.",
			markdownImageFailed: "Unable to insert the selected images. Select them again.",
			linkUrl: "Link address",
			imageUrl: "Image address",
			markdownInsert: "Insert",
			markdownCancel: "Cancel",
			markdownPlaceholder: "Start writing…",
			molecule: "Molecule",
			table: "Table",
			grid: "Grid",
			structureColumn: "Structure column",
			structures: "Structures",
			columns: "columns",
			none: "None",
			header: "First row is header",
			attributes: "Grid attributes",
			empty: "The CSV file is empty.",
			invalid: "The CSV file is malformed.",
			tooLarge: "The CSV file exceeds the supported limit.",
			noStructure: "No structure column found.",
			runtimeError: "Unable to load the molecule renderer.",
			invalidSmiles: "Invalid structure",
			emptySmiles: "Empty structure",
			loading: "Loading structure…",
			previous: "Previous",
			next: "Next",
			page: "Page",
			file: "File",
			protein: "Protein",
			cartoon: "Ribbon",
			stick: "Stick",
			sphere: "Sphere",
			reset: "Reset view",
			atoms: "Atoms",
			showCartoon: "Show ribbon",
			cartoonThickness: "Ribbon thickness",
			cartoonWidth: "Ribbon width",
			cartoonColor: "Ribbon color",
			cartoonSecondary: "Secondary structure",
			cartoonChain: "By chain",
			cartoonSingle: "Single color",
			cartoonSpectrum: "Rainbow",
			cartoonCustomColor: "Custom ribbon color",
			cartoonLegend: "Ribbon color legend",
			cartoonCoil: "Loops",
			cartoonShape: "Ribbon cross-section",
			cartoonOval: "Rounded",
			cartoonRectangle: "Flat",
			cartoonEdged: "Edged",
			invalidProtein: "No valid atoms found.",
			unsupportedProtein: "Unsupported structure format. Open a PDB, ENT, CIF, mmCIF or PDBML XML file; decompress gzip files first.",
			graphicsError: "Unable to initialize the structure viewer.",
			structureChoice: "Structure",
			interactions: "Ligand interactions",
			originalRecords: "Original CSV records; interaction labels are supplied by the file.",
			allRecords: "Show all records",
			ligand: "Ligand",
			highlightLigand: "Highlight ligand",
			pocketResidues: "CSV pocket residues",
			nearbyResidues: "Nearby residues (5 Å)",
			surface: "Surface",
			spin: "Spin",
			focusLigand: "Focus ligand",
			savePng: "Save PNG",
			surfaceTransparency: "Surface transparency",
			ligandAppearance: "Ligand appearance",
			ligandPickHint: "Click a ligand in the viewer or choose it above. Appearance settings are saved separately for each ligand in this page.",
			showLigand: "Show ligand",
			ligandRepresentation: "Ligand representation",
			ballstick: "Ball and stick",
			ligandColorMode: "Ligand coloring",
			ligandElement: "By element",
			ligandCarbon: "Custom carbon color",
			ligandCustomColor: "Ligand color",
			ligandStickRadius: "Bond radius",
			ligandSphereScale: "Atom size",
			resetLigandAppearance: "Reset ligand appearance",
			backgroundColor: "Background",
			backgroundDefault: "Default",
			backgroundWhite: "White",
			backgroundGray: "Gray",
			backgroundBlack: "Black",
			backgroundCustom: "Custom",
			customBackgroundColor: "Custom background color",
			transparentPng: "Export with transparent background",
			surfaceColor: "Surface color",
			surfaceBlue: "Blue",
			surfaceSecondary: "Secondary structure",
			surfaceWhite: "White",
			surfaceHydrophobicity: "Hydrophobicity",
			surfaceLegend: "Surface color legend",
			surfaceHelix: "Helix",
			surfaceSheet: "Sheet",
			surfaceCoil: "Coil",
			surfaceUnknown: "Unknown",
			surfaceHydrophilic: "Hydrophilic",
			surfaceHydrophobic: "Hydrophobic",
			chains: "Chains",
			blankChain: "Unnamed chain",
			noLigand: "No non-water ligand found.",
			gestures: "Drag to rotate · Scroll to zoom · Right-drag to pan",
			structureError: "Unable to load the public structure. Check your connection and retry.",
			retry: "Retry",
			exportError: "Unable to save the image. Try again.",
			chooseFile: "Choose local file",
			download: "Download original",
			examples: "Examples",
			molecules: "Molecules",
			fileError: "Unable to open file.",
			editPdb: "Edit PDB",
			atomTable: "Atom table",
			pdbSource: "PDB source",
			atomSerial: "Serial",
			atomName: "Atom",
			residue: "Residue",
			chain: "Chain",
			atomRecord: "Record",
			occupancy: "Occupancy",
			temperature: "B factor",
			sourceLine: "line",
			editCoordinates: "Edit coordinates, occupancy, or B factor. Press Enter or leave a cell to apply it.",
			editCellInvalid: "Enter a decimal that fits this PDB column.",
			editInvalid: "PDB source has invalid or missing atom coordinates. Fix the source to update the model and table.",
			editSaving: "Saving changes…",
			editSaved: "Saved to the original file.",
			editConflict: "The file changed on disk. Copy your edits before discarding the draft and reopening the file.",
			editFailed: "Save could not be confirmed. Your draft is kept. Retry or copy your edits.",
			editDiscard: "Discard draft and reopen file",
			editLocal: "Draft updated in this page.",
			editLocalNotice: "Edits stay in this page. Download the edited PDB to keep a copy.",
			downloadEdited: "Download edited PDB"
		};
		/** Chinese viewer labels. */
		const zh = {
			moleculeTitle: "分子",
			proteinTitle: "蛋白质结构",
			markdownTitle: "Markdown 编辑器",
			markdownEditor: "Markdown 编辑器",
			bodyText: "正文",
			heading1: "标题 1",
			heading2: "标题 2",
			heading3: "标题 3",
			bold: "粗体",
			italic: "斜体",
			strike: "删除线",
			bulletList: "无序列表",
			numberedList: "有序列表",
			checklist: "待办列表",
			markdownLink: "链接",
			markdownImage: "添加图片",
			moreBlocks: "更多",
			quote: "引用",
			codeBlock: "代码块",
			horizontalRule: "分隔线",
			markdownImageCount: "一次最多选择 {count} 张图片。",
			markdownImageType: "请选择图片文件。",
			markdownImageSize: "每张图片不能超过 {size} MB。",
			markdownImageFailed: "无法插入所选图片，请重新选择。",
			linkUrl: "链接地址",
			imageUrl: "图片地址",
			markdownInsert: "插入",
			markdownCancel: "取消",
			markdownPlaceholder: "开始输入…",
			molecule: "分子",
			table: "表格",
			grid: "网格",
			structureColumn: "结构列",
			structures: "结构",
			columns: "列",
			none: "无",
			header: "首行是表头",
			attributes: "网格属性",
			empty: "CSV 文件为空。",
			invalid: "CSV 文件格式错误。",
			tooLarge: "CSV 文件超出支持的限制。",
			noStructure: "未找到结构列。",
			runtimeError: "无法加载分子绘图器。",
			invalidSmiles: "结构无效",
			emptySmiles: "结构为空",
			loading: "正在加载结构…",
			previous: "上一页",
			next: "下一页",
			page: "页",
			file: "文件",
			protein: "蛋白质",
			cartoon: "Ribbon（带状）",
			stick: "棒状",
			sphere: "球状",
			reset: "重置视角",
			atoms: "原子数",
			showCartoon: "显示 Ribbon",
			cartoonThickness: "Ribbon 厚度",
			cartoonWidth: "Ribbon 宽度",
			cartoonColor: "Ribbon 配色",
			cartoonSecondary: "二级结构",
			cartoonChain: "按链",
			cartoonSingle: "单色",
			cartoonSpectrum: "彩虹",
			cartoonCustomColor: "Ribbon 颜色",
			cartoonLegend: "Ribbon 配色图例",
			cartoonCoil: "连接线",
			cartoonShape: "Ribbon 截面",
			cartoonOval: "圆润",
			cartoonRectangle: "扁平",
			cartoonEdged: "棱角",
			invalidProtein: "未找到有效原子。",
			unsupportedProtein: "不支持此结构格式。请选择 PDB、ENT、CIF、mmCIF 或 PDBML XML 文件；gzip 文件请先解压。",
			graphicsError: "无法初始化结构查看器。",
			structureChoice: "结构",
			interactions: "配体相互作用",
			originalRecords: "原始 CSV 记录；相互作用分类来自文件",
			allRecords: "显示全部记录",
			ligand: "配体",
			highlightLigand: "高亮配体",
			pocketResidues: "CSV 口袋残基",
			nearbyResidues: "邻近残基（5 Å）",
			surface: "表面",
			spin: "自旋",
			focusLigand: "聚焦配体",
			savePng: "保存 PNG",
			surfaceTransparency: "表面透明度",
			ligandAppearance: "配体外观",
			ligandPickHint: "点击画布中的配体，或从上方列表选择。每个配体的外观设置在当前页面分别保留。",
			showLigand: "显示配体",
			ligandRepresentation: "配体显示方式",
			ballstick: "球棍",
			ligandColorMode: "配体配色",
			ligandElement: "按元素",
			ligandCarbon: "自定义碳原子颜色",
			ligandCustomColor: "配体颜色",
			ligandStickRadius: "键棒半径",
			ligandSphereScale: "原子球大小",
			resetLigandAppearance: "重置配体外观",
			backgroundColor: "背景",
			backgroundDefault: "默认",
			backgroundWhite: "白色",
			backgroundGray: "灰色",
			backgroundBlack: "黑色",
			backgroundCustom: "自定义",
			customBackgroundColor: "自定义背景颜色",
			transparentPng: "透明背景导出",
			surfaceColor: "表面配色",
			surfaceBlue: "蓝色",
			surfaceSecondary: "二级结构",
			surfaceWhite: "白色",
			surfaceHydrophobicity: "亲疏水性",
			surfaceLegend: "表面配色图例",
			surfaceHelix: "螺旋",
			surfaceSheet: "折叠",
			surfaceCoil: "线圈",
			surfaceUnknown: "未知",
			surfaceHydrophilic: "亲水",
			surfaceHydrophobic: "疏水",
			chains: "链",
			blankChain: "未命名链",
			noLigand: "未找到非水配体",
			gestures: "拖拽旋转 · 滚轮缩放 · 右键拖拽平移",
			structureError: "无法加载公共结构，请检查网络后重试",
			retry: "重试",
			exportError: "无法保存图片，请重试",
			chooseFile: "选择本地文件",
			download: "下载原文件",
			examples: "示例",
			molecules: "分子",
			fileError: "无法打开文件。",
			editPdb: "编辑 PDB",
			atomTable: "原子表",
			pdbSource: "PDB 原文",
			atomSerial: "序号",
			atomName: "原子",
			residue: "残基",
			chain: "链",
			atomRecord: "记录类型",
			occupancy: "占有率",
			temperature: "B 因子",
			sourceLine: "第",
			editCoordinates: "可编辑坐标、占有率或 B 因子。按 Enter 或离开单元格应用修改。",
			editCellInvalid: "请输入符合 PDB 列宽的小数。",
			editInvalid: "PDB 原文中的原子坐标无效或缺失。请修正原文以更新模型和表格。",
			editSaving: "正在保存修改…",
			editSaved: "已保存到原文件。",
			editConflict: "磁盘上的文件已更改。请先复制修改，再丢弃草稿并重新打开文件。",
			editFailed: "无法确认保存结果，草稿仍保留。请重试或复制修改。",
			editDiscard: "丢弃草稿并重新打开文件",
			editLocal: "已更新本页草稿。",
			editLocalNotice: "修改仅保留在此页面。请下载修改后的 PDB 以保留副本。",
			downloadEdited: "下载修改后的 PDB"
		};
		//#endregion
		//#region src/client/apply.tsx
		const molecule = "@transo/transo-bio-preview/molecule";
		const protein = "@transo/transo-bio-preview/protein";
		const markdown = "@transo/transo-bio-preview/markdown";
		const coordinates = `${protein}/coordinates`;
		const pdbml = `${protein}/xml`;
		const namespace = "transoBioExplorer";
		const dictionaries = {
			en,
			zh
		};
		const MoleculeTable = (0, react.lazy)(async () => ({ default: (await require.async("./client.MoleculeTable.js")).MoleculeTable }));
		const ProteinViewer = (0, react.lazy)(async () => ({ default: (await require.async("./client.ProteinViewer.js")).ProteinViewer }));
		const ProteinEditor = (0, react.lazy)(async () => ({ default: (await require.async("./client.ProteinViewer.js")).ProteinEditor }));
		const MarkdownEditor = (0, react.lazy)(async () => ({ default: (await require.async("./client.MarkdownEditor.js")).MarkdownEditor }));
		function Body({ content, resourceAddress, t, kind }) {
			if (content.kind !== "bytes") return null;
			const labels = Object.fromEntries(Object.keys(en).map((key) => [key, t(key)]));
			const text = new TextDecoder("utf-8", { ignoreBOM: kind === "markdown" || kind === "pdb" && content.editor !== void 0 }).decode(content.data);
			const fileName = decodeURIComponent(resourceAddress.split("/").at(-1) ?? resourceAddress);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react.Suspense, {
				fallback: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: labels.loading }),
				children: kind === "csv" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MoleculeTable, {
					text,
					fileName,
					labels
				}) : kind === "markdown" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MarkdownEditor, {
					text,
					fileName,
					labels,
					...content.editor
				}, resourceAddress) : content.editor === void 0 || proteinFormat(fileName) !== "pdb" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProteinViewer, {
					text,
					fileName,
					labels
				}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProteinEditor, {
					text,
					fileName,
					labels,
					...content.editor
				}, resourceAddress)
			});
		}
		function MoleculeBody(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Body, {
				...props,
				kind: "csv"
			});
		}
		function ProteinBody(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Body, {
				...props,
				kind: "pdb"
			});
		}
		function MarkdownBody(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Body, {
				...props,
				kind: "markdown"
			});
		}
		/** Required client registries. */
		const inject = [
			"slots",
			"locale",
			"documentPreviews"
		];
		/** Register viewers for authorized complete-byte document previews. */
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(namespace, {
				...dictionaries,
				ja: dictionaries.en,
				es: dictionaries.en,
				fr: dictionaries.en,
				de: dictionaries.en,
				ru: dictionaries.en,
				pt: dictionaries.en
			}));
			const t = ctx.locale.bind(namespace);
			ctx.effect(() => ctx.documentPreviews.register({
				id: molecule,
				extensions: ["csv"],
				title: () => t("moleculeTitle"),
				loading: "bytes-complete",
				matchesContent: (data) => {
					const text = new TextDecoder().decode(data);
					return hasSmilesColumn(text) || interactionStructures(parseCsv(text)).length > 0;
				}
			}));
			ctx.effect(() => ctx.documentPreviews.register({
				id: protein,
				extensions: ["pdb", "ent"],
				title: () => t("proteinTitle"),
				loading: "bytes-complete",
				editText: true
			}));
			ctx.effect(() => ctx.documentPreviews.register({
				id: coordinates,
				extensions: ["cif", "mmcif"],
				title: () => t("proteinTitle"),
				loading: "bytes-complete"
			}));
			ctx.effect(() => ctx.documentPreviews.register({
				id: pdbml,
				extensions: ["xml"],
				title: () => t("proteinTitle"),
				loading: "bytes-complete",
				matchesContent: (data) => isPdbml(new TextDecoder().decode(data))
			}));
			ctx.effect(() => ctx.documentPreviews.register({
				id: markdown,
				extensions: ["md", "markdown"],
				priority: "extension",
				title: () => t("markdownTitle"),
				loading: "bytes-complete",
				editText: true
			}));
			ctx.effect(() => ctx.slots.inject("sidebar.right.tab.document", () => ctx.slots.register({
				name: "sidebar.right.tab.document",
				key: molecule,
				locale: namespace
			}, MoleculeBody)));
			for (const key of [
				protein,
				coordinates,
				pdbml
			]) ctx.effect(() => ctx.slots.inject("sidebar.right.tab.document", () => ctx.slots.register({
				name: "sidebar.right.tab.document",
				key,
				locale: namespace
			}, ProteinBody)));
			ctx.effect(() => ctx.slots.inject("sidebar.right.tab.document", () => ctx.slots.register({
				name: "sidebar.right.tab.document",
				key: markdown,
				locale: namespace
			}, MarkdownBody)));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map