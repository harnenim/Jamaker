import "./SubtitleObject.js";
import "./polygon-clipping.umd.min.js";

window.Combine = {
	css: 'font-family: 맑은 고딕;'
,	defaultSize: 18 // TODO: 설정에서 바뀌도록... 하려면 서브 프로그램에서도 설정을 불러와야 하는데...
};

if (!Uint8Array.fromBase64) {
	// WebView2 구버전에서 업데이트 안 됐을 경우
	Uint8Array.fromBase64 = (base64) => {
		return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
	};
	Uint8Array.prototype.toBase64 = function() {
		const CHUNK_SIZE = 0xC000;
		let result = "";
		if (this.length <= CHUNK_SIZE) {
			result = btoa(String.fromCharCode(...this));
		} else {
			for (let i = 0; i < this.length; i += CHUNK_SIZE) {
				result += btoa(String.fromCharCode(...this.subarray(i, i + CHUNK_SIZE)));
			}
		}
		return result;
	};
}

window.safeFormularRegex = /^[0-9\.\s+\-*/%()]+$/;
window.evalNumber = (v) => {
	if (safeFormularRegex.test(v)) {
		return eval(v);
	} else {
		console.log("evalNumber failed: " + v);
		return 0;
	}
}

{
	const STIME = 0;
	const STYPE = 1;
	const ETIME = 2;
	const ETYPE = 3;
	const TEXT  = 4;
	const ATTRS = 5;
	const LINES = 6;
	const WIDTH = 7;
	const SIZED = 8;
	
	const UPPER = 4;
	const LOWER = 5;
	
	const LOG = false;
	
	// 다중 결합에 대해 중간 싱크 처리를 위한 부분
	SyncType.combinedNormal = 4;
	SyncType.combinedFrame  = 5;
	SyncType.combinedInner  = 6;
	Smi.TypeParser[SyncType.combinedNormal] = "\t\t";
	Smi.TypeParser[SyncType.combinedFrame ] = " \t\t";
	Smi.TypeParser[SyncType.combinedInner ] = "\t\t\t";
	Smi._getSyncType = Smi.getSyncType;
	Smi.getSyncType = function(syncLine) {
		if (syncLine.endsWith("\t\t>")) {
			switch (syncLine[syncLine.length - 4]) {
				case '\t':
					return SyncType.combinedInner;
				case ' ':
					return SyncType.combinedFrame;
			}
			return SyncType.combinedNormal;
		}
		return Smi._getSyncType(syncLine);
	}
	
	function isClear(attr, br=null) {
		// 공백문자가 들어가도 무관한 속성
		return !attr.u
		    && !attr.s
		    && (br ? (br.fs == attr.fs) : !attr.fs)
		    && !attr.fn
		    && !attr.typing // 타이핑 같은 건 결합 전에 사라져야 함
		    && !attr.furigana;
	}
	const LOG_SIZE = 5000; // 샘플 테스트로 정한 값
	const wLogs = {}; // width 측정 기록을 남겨서 재활용
	let wCount = 0;
	let cAttrs = [];
	function append(attr, withFs) {
		const cAttr = new Attr(attr, attr.text.replaceAll("&nbsp;", " "), true);
		cAttr.fs = ((withFs && cAttr.fs) ? cAttr.fs : Combine.defaultSize);
		
		// 폰트에 따른 가중치 계산 필요
		cAttr.fs *= Subtitle.getFontRatio((cAttr.fn && cAttr.fn.length) ? cAttr.fn : Subtitle.Width.DEFAULT_FONT.fontFamily);
		
		cAttr.fc = null; // width엔 영향을 미치지 않고 색상만 변하는 페이드 같은 곳에서 불필요한 연산을 만들지 않도록 색상값 무시
		cAttr.furigana = null;
		cAttrs.push(cAttr);
	}
	window.cTime = 0;
	window.hTime = 0;
	function getAttrWidth(attrs, withFs=false) {
		cAttrs = [];
		attrs.forEach((attr) => {
			if (attr.attrs) {
				attr.attrs.forEach((subAttr) => {
					append(subAttr, withFs);
				});
			} else {
				append(attr, withFs);
			}
		});
		let html = Smi.fromAttrs(cAttrs, Combine.defaultSize).replaceAll("\n", "<br>");
		let width = 0;
		const log = wLogs[html];
		if (log) {
			log.index = wCount++;
			width = log.width;
		} else {
			Combine.checker.innerHTML = html;
			width = Combine.checker.clientWidth;
			wLogs[html] = {
					index: wCount++
				,	width: width
			};
		}
		if (wCount >= LOG_SIZE && wCount % LOG_SIZE == 0) {
			clearWidthLogs(LOG_SIZE);
		}
		if (LOG) console.log(width, attrs);
		return width;
	}
	// 저장된 값이 일정 수준을 넘지 않도록 함
	window.clearWidthLogs = function(remains=5000) {
		let count = Object.keys(wLogs).length - remains;
		if (count <= 0) return; // 안 지워도 되는 경우
		
		const limit = wCount - remains;
		for (let html in wLogs) {
			if (wLogs[html].index < limit) {
				delete wLogs[html];
				if (--count == 0) {
					// 지울 만큼 지웠으면 멈춰도 됨
					break;
				}
			}
		}
	}
	function initChecker() {
		if (!Combine.checker) {
			Combine.checker = document.createElement("span");
			Combine.checker.classList.add("width-checker");
			document.body.append(Combine.checker);
			const _style = document.createElement("style");
			_style.innerHTML = "\n"
				+ "	.width-checker, .width-checker * {\n"
				+ "	white-space: pre;\n"
				+ "	font-size: 144px;\n"
				+ "	font-weight: bold;\n"
				+ "}";
			document.head.append(_style);
		}
		Combine.checker.setAttribute("style", Combine.css);
		Combine.checker.style.display = "inline-block";
	}
	
	function getSyncLine(sync, type) {
		let line = null;
		if (window.SmiEditor) {
			line = SmiEditor.makeSyncLine(sync, type + 1);
		} else {
			line = `<Sync Start=${sync}><P Class=KRCC${ Smi.TypeParser[type] }>`;
		}
		return line;
	}
	
	function parse(text) {
		const smis = new SmiFile(text).body;
		smis.push(new Smi(35999999, SyncType.normal, "&nbsp;"));
		
		const syncs = [];
		let last = null;
		smis.forEach((smi) => {
			if (last) { // 이전 것 남아있으면 종료싱크 부여
				last[ETIME] = smi.start;
				last[ETYPE] = smi.syncType;
				last = null;
			}
			if (smi.text.startsWith("<!--")) {
				// 결합 전 주석 제거
				let commentEnd = smi.text.indexOf("-->\n");
				if (commentEnd > 0) {
					smi.text = smi.text.substring(commentEnd + 4);
				}
			}
			// 내용물이 없더라도 줄바꿈을 위해 넣었을 수 있음
			let isEmpty = true;
			if ((smi.text.search(/<br>/gi) >= 0)
			 || (smi.text.search(/<b>　<\/b>/gi) >= 0)) {
				isEmpty = false;
			}
			if (isEmpty) {
				Subtitle._tmp.innerHTML = smi.text;
				if (Subtitle._tmp.innerText.trim()) {
					isEmpty = false;
				}
			}
			if (!isEmpty) {
				const lines = [];
				smi.text.split(/<br>/gi).forEach((line) => {
					lines.push((line.search(/<ruby>/gi) >= 0) ? true : false);
				});
				const attrs = smi.toAttrs(false);
				const defaultWidth = getAttrWidth(attrs);
				const sizedWidth   = getAttrWidth(attrs, true);
				syncs.push(last = [smi.start, smi.syncType, 0, 0, smi.text, attrs, lines, defaultWidth, sizedWidth]);
			}
		});
		return syncs;
	}
	
	Combine.combine = (inputUpper, inputLower) => {
		const funcFrom = window.log ? log("combine start") : 0;
		
		// 결합 로직 돌아갈 때 문법 하이라이트가 있으면 성능 저하됨
		// ... 지금은 개선해서 큰 저하 없을지도?
		initChecker();
		const upperSyncs = parse(inputUpper);
		const lowerSyncs = parse(inputLower);
		
		const groups = [];
		{
			let group = null;
			let ui = 0;
			let li = 0;
			while  ((ui <= upperSyncs.length) && (li <= lowerSyncs.length)) {
				if ((ui == upperSyncs.length) && (li == lowerSyncs.length)) {
					break;
				}
				const us = (ui < upperSyncs.length) ? upperSyncs[ui] : [35999999, 35999999, null, 0];
				const ls = (li < lowerSyncs.length) ? lowerSyncs[li] : [35999999, 35999999, null, 0];
				
				if (us[STIME] < ls[STIME]) { // 위가 바뀜
					if (group
						&& (   (   (us[STYPE] == SyncType.inner) // 중간 싱크
						        || (us[STYPE] == SyncType.combinedNormal)
						        || (us[STYPE] == SyncType.combinedFrame)
						        || (us[STYPE] == SyncType.combinedInner)
						       )
						    || (group.lower.length && (group.lower[group.lower.length - 1][ETIME] > us[STIME]))
						   )
					) { // 그룹 유지
						group.upper.push(us);
						if (us[LINES].length > group.maxLines[0].length) {
							let add = us[LINES].length - group.maxLines[0].length;
							const rubys = [];
							for (let i = 0; i < add; i++) {
								rubys.push(false);
							}
							rubys.push(...group.maxLines[0]);
							group.maxLines[0] = rubys;
						}
						{
							let add = group.maxLines[0].length - us[LINES].length;
							for (let i = 0; i < us[LINES].length; i++) {
								if (us[LINES][i]) {
									group.maxLines[0][add + i] = true;
								}
							}
						}
						group.maxWidth = Math.max(group.maxWidth, us[WIDTH]);
						group.maxSized = Math.max(group.maxSized, us[SIZED]);
						
					} else { // 아래가 없거나 끝남 -> 그룹 끊김
						groups.push(group = {
								upper: [us]
							,	lower: []
							,	maxLines: [us[LINES], []]
							,	maxWidth: us[WIDTH]
							,	maxSized: us[SIZED]
						});
					}
					ui++;
					
				} else if (ls[STIME] < us[STIME]) { // 아래가 바뀜
					if (group
						&& (   (   (ls[STYPE] == SyncType.inner) // 중간 싱크
						        || (ls[STYPE] == SyncType.combinedInner)
						       )
						    || (group.upper.length && (group.upper[group.upper.length - 1][ETIME] > ls[STIME]))
						   )
					) { // 그룹 유지
						group.lower.push(ls);
						if (ls[LINES].length > group.maxLines[1].length) {
							let add = ls[LINES].length - group.maxLines[1].length;
							const rubys = [];
							for (let i = 0; i < add; i++) {
								rubys.push(false);
							}
							rubys.push(...group.maxLines[1]);
							group.maxLines[1] = rubys;
						}
						{
							let add = group.maxLines[1].length - ls[LINES].length;
							for (let i = 0; i < ls[LINES].length; i++) {
								if (ls[LINES][i]) {
									group.maxLines[1][add + i] = true;
								}
							}
						}
						group.maxWidth = Math.max(group.maxWidth, ls[WIDTH]);
						group.maxSized = Math.max(group.maxSized, ls[SIZED]);
						
					} else { // 위가 없거나 끝남 -> 그룹 끊김
						groups.push(group = {
								upper: []
							,	lower: [ls]
							,	maxLines: [[], ls[LINES]]
							,	maxWidth: ls[WIDTH]
							,	maxSized: ls[SIZED]
						});
					}
					li++;
					
				} else { // 둘이 같이 바뀜
					if ((us[STYPE] == SyncType.inner)
					 || (ls[STYPE] == SyncType.inner)
					 || (us[STYPE] == SyncType.combinedNormal)
					 || (us[STYPE] == SyncType.combinedFrame)
					 || (us[STYPE] == SyncType.combinedInner)
					 || (ls[STYPE] == SyncType.combinedInner)) {
						// 하나라도 중간 싱크 - 그룹 유지
						group.upper.push(us);
						group.lower.push(ls);
						if (us[LINES].length > group.maxLines[0].length) {
							let add = us[LINES].length - group.maxLines[0].length;
							const rubys = [];
							for (let i = 0; i < add; i++) {
								rubys.push(false);
							}
							rubys.push(...group.maxLines[0]);
							group.maxLines[0] = rubys;
						}
						{
							let add = group.maxLines[0].length - us[LINES].length;
							for (let i = 0; i < us[LINES].length; i++) {
								if (us[LINES][i]) {
									group.maxLines[0][add + i] = true;
								}
							}
						}
						if (ls[LINES].length > group.maxLines[1].length) {
							let add = ls[LINES].length - group.maxLines[1].length;
							const rubys = [];
							for (let i = 0; i < add; i++) {
								rubys.push(false);
							}
							rubys.push(...group.maxLines[1]);
							group.maxLines[1] = rubys;
						}
						{
							let add = group.maxLines[1].length - ls[LINES].length;
							for (let i = 0; i < ls[LINES].length; i++) {
								if (ls[LINES][i]) {
									group.maxLines[1][add + i] = true;
								}
							}
						}
						group.maxWidth = Math.max(group.maxWidth, us[WIDTH]);
						group.maxWidth = Math.max(group.maxWidth, ls[WIDTH]);
						group.maxSized = Math.max(group.maxSized, us[SIZED]);
						group.maxSized = Math.max(group.maxSized, ls[SIZED]);
						
					} else {
						// 새 그룹
						groups.push(group = {
								upper: [us]
							,	lower: [ls]
							,	maxLines: [us[LINES], ls[LINES]]
							,	maxWidth: Math.max(us[WIDTH], ls[WIDTH])
							,	maxSized: Math.max(us[SIZED], ls[SIZED])
						});
					}
					ui++;
					li++;
				}
			}
		}
		groups.forEach((group) => {
			const withFontSize = group.maxSized < group.maxWidth;
			const groupMaxWidth = withFontSize ? group.maxSized : group.maxWidth;
			group.lines = [];
			let last = null;
			
			// 팟플레이어 왼쪽 정렬에서 좌우로 흔들리지 않도록 최대한 잡아줌
			if (group.upper.length && group.lower.length) {
				if (LOG) {
					console.log(group);
					console.log("group width: " + group.maxWidth);
					console.log("group sized width: " + group.maxSized);
				}
				
				[group.upper, group.lower].forEach((list) => {
					list.forEach((sync) => {
						// 줄 길이 채워주기
						const attrs = sync[ATTRS];
						if (LOG) {
							console.log(sync);
						}
						
						// 전체가 기본보다 작은 글씨로 감싸여 있을 경우
						// 과도한 줄바꿈 크기가 생기지 않도록 공백문자도 작게 넣어주기
						let maxFs = 0;
						for (let k = 0; k < attrs.length; k++) {
							const attr = attrs[k];
							if (attr.attrs) {
								// RUBY 태그인 경우 아래쪽 글씨만 좌우 폭 계산에 사용
								const subAttrs = attr.attrs;
								for (let ki = 0; ki < subAttrs.length; ki++) {
									const subAttr = subAttrs[ki];
									if (subAttr.text) {
										if (!subAttr.text.replaceAll("　", "").replaceAll("​", "").trim()) {
											continue;
										}
										if (attr.fs) {
											maxFs = Math.max(maxFs, subAttr.fs);
										} else {
											maxFs = Combine.defaultSize;
											break;
										}
									}
								}
								
							} else if (attr.text) {
								// 일반 태그
								if (!attr.text.replaceAll("　", "").replaceAll("​", "").trim()) {
									continue;
								}
								if (attr.fs) {
									maxFs = Math.max(maxFs, attr.fs);
								} else {
									maxFs = Combine.defaultSize;
									break;
								}
							}
						};
						
						let pad = "";
						if (sync[WIDTH] < group.maxWidth && sync[SIZED] < group.maxSized) {
							// 여백을 붙여서 제일 적절한 값 찾기
							if (withFontSize) {
								// 글씨 크기 적용했을 때 더 작아졌으면 이걸 기준으로 구함
								/*
								if (sync[WIDTH] > groupMaxWidth) {
									// 크기 조절 안 했을 때의 폭을 이미 넘어섰으면 작업 안 함
									if (LOG) console.log("width over");
									sync[TEXT] = Smi.fromAttrs(attrs).replaceAll("\n", "<br>");
									continue;
								}
								*/
							}
							let isEmpty = true;
							let width = sync[SIZED];
							let padsAttrs = attrs;
							let lastPad;
							let lastAttrs;
							let lastWidth;
							let closeAttr = null;
							const br = new Attr(null, "\n");
							
							// 좌우 여백 붙이기 전 줄 단위로 분리 및 기존 Zero-Width-Space 삭제
							let wasClear = false;
							let trimedLine = { attrs: [], isEmpty: true };
							const trimedLines = [trimedLine];
							for (let k = 0; k < attrs.length; k++) {
								if (attrs[k].attrs) {
									// RUBY 태그인 경우
									attrs[k].attrs.forEach((subAttr) => {
										const attrText = subAttr.text.replaceAll("​", "");
										let attr = new Attr(subAttr, attrText, true);
										
										if (attrText.length == 0) {
											// 내용물 없는 속성 무시
											return;
										}
										
										if (attr.text) {
											trimedLine.attrs.push({ attrs: [attr], furigana: attrs[k].furigana, rp: attrs[k].rp });
										}
										wasClear = isClear(attr, br);
										if (trimedLine.isEmpty && attr.text.replaceAll("　", "").trim().length) {
											trimedLine.isEmpty = isEmpty = false;
										}
									});
									continue;
								}
								const attrText = attrs[k].text.replaceAll("​", "");
								let attr = new Attr(attrs[k], attrText, true);
								
								if (attrText.length == 0) {
									// 내용물 없는 속성 무시
									if (k < attrs.length - 1) {
										continue;
											
									} else {
										// 종료 태그
										if (wasClear) {
											// 앞쪽에 공백문자 넣을 수 있으면 따로 뺌
											closeAttr = attr;
											break;
										}
									}
								}
								
								const attrLines = attrText.split("\n");
								if (attrLines.length > 1) {
									// 속성 안에 줄바꿈이 있었으면 분리 후 진행
									attr.text = attrLines[0];
									if (attr.text) {
										trimedLine.attrs.push(attr);
										wasClear = isClear(attr, br);
									} else {
										// 첫 줄바꿈 전에 내용 없으면 건너뜀
										wasClear = false;
									}
									
									if (trimedLine.isEmpty && attr.text.replaceAll("　", "").trim().length) {
										trimedLine.isEmpty = isEmpty = false;
									}
									
									for (let l = 1; l < attrLines.length; l++) {
										attr = new Attr(attr, attrLines[l], true);
										const isEmptyAttr = (attr.text.replaceAll("​", "").trim().length == 0);
										attr.splitted = wasClear; // 재결합 대상
										trimedLines.push(trimedLine = { attrs: [attr], isEmpty: isEmptyAttr });
										if (!isEmptyAttr) {
											isEmpty = false;
										}
									}
									
								} else {
									if (attr.text) {
										trimedLine.attrs.push(attr);
									}
									wasClear = isClear(attr, br);
									if (trimedLine.isEmpty && attr.text.replaceAll("　", "").trim().length) {
										trimedLine.isEmpty = isEmpty = false;
									}
								}
							}
							if (LOG) {
								console.log(attrs, trimedLines, isEmpty);
							}
							
							let checkThinSpace = false;
							let fullPad;
							let fullAttrs;
							let fullWidth;
							
							if (!isEmpty) {
								// 전체가 기본보다 작은 글씨로 감싸여 있을 경우
								// 과도한 줄바꿈 크기가 생기지 않도록 공백문자도 작게 넣어주기
								if (maxFs < Combine.defaultSize) {
									br.fs = maxFs;
								}
								do {
									if (checkThinSpace) {
										fullPad = pad;
										fullAttrs = padsAttrs;
										fullWidth = width;
										pad = lastPad + " "; // &ThinSpace;
									} else {
										lastPad = pad;
										lastAttrs = padsAttrs;
										lastWidth = width;
										pad = lastPad + " ";
									}
									padsAttrs = [];
									
									trimedLines.forEach((trimedLine, l) => {
										if (l > 0) {
											padsAttrs.push(br);
										}
										if (trimedLine.isEmpty) {
											// 빈 줄이면 그대로 추가
											padsAttrs.push(...trimedLine.attrs);
											
										} else {
											// zwsb 다시 채워주고 진행
											trimedLine.attrs.forEach((attr) => {
												if (attr.text) {
													attr.text = attr.text.replaceAll("  ", " ​ ");
												} else {
													// RUBY 태그 있을 때 attr.attrs에는 연속 공백문자 들어갈 일 없을 듯함
												}
											});
											
											if (trimedLine.attrs.length == 0) {
												// 해당 줄에 속성이 없을 때..는 없는 게 맞음
												
											} else if (trimedLine.attrs.length == 1) {
												// 해당 줄에 속성이 하나일 때
												let attr = trimedLine.attrs[0];
												if (isClear(attr, br)) {
													// 속성에 공백문자 포함 가능
													if (attr.splitted) {
														// 재결합 대상
														padsAttrs.pop(); // 미리 추가한 줄바꿈 제거
														const lastAttr = padsAttrs.pop();
														attr = new Attr(attr, lastAttr.text + "\n​" + pad + attr.text + pad + "​", true);
														padsAttrs.push(attr);
													} else {
														attr = new Attr(attr, "​" + pad + attr.text + pad + "​", true);
														padsAttrs.push(attr);
													}
												} else {
													// 속성 밖에 공백문자 추가
													padsAttrs.push(new Attr(br, "​" + pad));
													padsAttrs.push(attr);
													padsAttrs.push(new Attr(br, pad + "​"));
												}
												
											} else {
												// 해당 줄에 속성이 여러 개일 때
												
												// 처음 속성
												let attr = trimedLine.attrs[0];
												if (isClear(attr, br)) {
													// 속성에 공백문자 포함 가능
													if (attr.splitted) {
														// 재결합 대상
														padsAttrs.pop(); // 미리 추가한 줄바꿈 제거
														const lastAttr = padsAttrs.pop();
														attr = new Attr(attr, lastAttr.text + "\n​" + pad + attr.text, true);
														padsAttrs.push(attr);
													} else {
														attr = new Attr(attr, "​" + pad + attr.text, true);
														padsAttrs.push(attr);
													}
												} else {
													// 속성 밖에 공백문자 추가
													padsAttrs.push(new Attr(br, "​" + pad));
													padsAttrs.push(attr);
												}
												
												// 중간 속성은 그대로 넣음
												for (let k = 1; k < trimedLine.attrs.length - 1; k++) {
													padsAttrs.push(trimedLine.attrs[k]);
												}
												
												// 마지막 속성
												attr = trimedLine.attrs[trimedLine.attrs.length - 1];
												if (isClear(attr, br)) {
													// 속성에 공백문자 포함
													padsAttrs.push(new Attr(attr, attr.text + pad + "​", true));
												} else {
													// 속성 밖에 공백문자 포함
													padsAttrs.push(attr);
													padsAttrs.push(new Attr(br, pad + "​"));
												}
											}
										}
									});
									if (closeAttr) {
										// 종료 태그 붙이기
										padsAttrs.push(closeAttr);
									} else {
										padsAttrs.push(new Attr()); // 종료태그 필수
									}
									width = getAttrWidth(padsAttrs, withFontSize);
									if (LOG) console.log(padsAttrs, width);
									
									if (width == groupMaxWidth || checkThinSpace) {
										break;
									}
									if (width > groupMaxWidth) {
										// ThinSpace 추가 검증
										//checkThinSpace = true;
										// 팟플레이어에서 실험 결과 일반 공백이랑 같은 폭을 차지함
										break;
									}
								} while (true);
							}
							
							if (LOG) console.log("width", groupMaxWidth, lastWidth, width, fullWidth);
							
							if ((width - groupMaxWidth) > (groupMaxWidth - lastWidth)) {
								// 마지막 공백문자 추가 안 한 게 더 폭이 비슷함
								pad = lastPad;
								padsAttrs = lastAttrs;
								width = lastWidth;
								if (LOG) console.log(padsAttrs, width);
								
							} else if (checkThinSpace && ((fullWidth - groupMaxWidth) < (groupMaxWidth - width))) {
								// 마지막에 ThinSpace 추가한 것보다 FullSpace 추가한 게 더 폭이 비슷함
								pad = fullPad;
								padsAttrs = fullAttrs;
								width = fullWidth;
								if (LOG) console.log(padsAttrs, width);
							}
							
							sync[TEXT] = Smi.fromAttrs(padsAttrs).replaceAll("\n", "<br>").replaceAll(/<RP>(^<)*<\/RP>/gi, "");
							
						} else {
							sync[TEXT] = Smi.fromAttrs(attrs).replaceAll("\n", "<br>");
						}
					});
				});
			}
			{	let ui = 0;
				let li = 0;
				while  ((ui <= group.upper.length) && (li <= group.lower.length)) {
					if ((ui == group.upper.length) && (li == group.lower.length)) {
						break;
					}
					const us = (ui < group.upper.length) ? group.upper[ui] : [35999999, 35999999, null, 0];
					const ls = (li < group.lower.length) ? group.lower[li] : [35999999, 35999999, null, 0];
						
					if (us[STIME] < ls[STIME]) { // 위가 바뀜
						if (!last) { // 첫 싱크
							group.lines.push(last = [us[STIME], us[STYPE], us[ETIME], us[ETYPE], us, null]);
							
						} else {
							// 아래는 유지하고 위는 바뀐 걸 추가
							if (last[STIME] == us[STIME]) {
								last[UPPER] = us;
							} else if (us[STIME] < last[ETIME]) {
								const curr = [us[STIME], us[STYPE], last[ETIME], last[ETYPE], us, last[LOWER]];
								last[ETIME] = us[STIME];
								last[ETYPE] = us[STYPE];
								group.lines.push(last = curr);
							}
							
							if (us[ETIME] < last[ETIME]) { // 위가 먼저 끝남
								const curr = [us[ETIME], us[ETYPE], last[ETIME], last[ETYPE], null, last[LOWER]];
								last[ETIME] = us[ETIME];
								last[ETYPE] = us[ETYPE];
								group.lines.push(last = curr);
							} else if (us[ETIME] > last[ETIME]) { // 아래가 먼저 끝남
								group.lines.push(last = [last[ETIME], last[ETYPE], us[ETIME], us[ETYPE], us, null]);
							} else {
								// 둘 다 끝남 -> 그룹 끝
							}
						}
						ui++;
						
					} else if (ls[STIME] < us[STIME]) { // 아래가 바뀜
						if (!last) { // 첫 싱크
							group.lines.push(last = [ls[STIME], ls[STYPE], ls[ETIME], ls[ETYPE], null, ls]);
							
						} else {
							// 위는 유지하고 아래는 바뀐 걸 추가
							if (last[STIME] == ls[STIME]) {
								last[LOWER] = ls;
							} else if (ls[STIME] < last[ETIME]) {
								const curr = [ls[STIME], ls[STYPE], last[ETIME], last[ETYPE], last[UPPER], ls];
								last[ETIME] = ls[STIME];
								last[ETYPE] = ls[STYPE];
								group.lines.push(last = curr);
							}
							
							if (ls[ETIME] < last[ETIME]) { // 아래가 먼저 끝남
								const curr = [ls[ETIME], ls[ETYPE], last[ETIME], last[ETYPE], last[TEXT], null];
								last[ETIME] = ls[ETIME];
								last[ETYPE] = ls[ETYPE];
								group.lines.push(last = curr);
							} else if (ls[ETIME] > last[ETIME]) { // 위가 먼저 끝남
								group.lines.push(last = [last[ETIME], last[ETYPE], ls[ETIME], ls[ETYPE], null, ls]);
							} else {
								// 둘 다 끝남 -> 그룹 끝
							}
						}
						li++;
						
					} else { // 둘이 같이 바뀜(그룹 첫 싱크에서만 가능)
						let ss = us;
						if (ls[ETIME] < us[ETIME]) {
							ss = ls;
							li++;
						} else {
							ui++;
						}
						group.lines.push(last = [us[STIME], us[STYPE], ss[ETIME], ss[ETYPE], us, ls]);
					}
				}
			}
		});
		Combine.checker.innerText = "";
		Combine.checker.style.display = "none";
		
		const lines = [];
		let lastSync = 0;
		groups.forEach((group, gi) => {
			group.lines.forEach((line, i) => {
				if (line[STIME] < 0) {
					// 건너뛰기
					return;
				}
				if (lastSync < line[STIME]) {
					if (gi > 0) { // 처음일 땐 제외
						lines.push("&nbsp;");
					}
					lines.push(getSyncLine(line[STIME], line[STYPE]));
				}
				if (group.upper.length == 0) {
					lines.push(line[LOWER] ? line[LOWER][TEXT] : "&nbsp;");
				} else if (group.lower.length == 0) {
					lines.push(line[UPPER] ? line[UPPER][TEXT] : "&nbsp;");
				} else {
					// 위쪽은 따로 채우지 않음
					if (line[UPPER]) {
						let text = line[UPPER][TEXT];
						let lowerText = "";
						// 중간 공백줄 채우기
						for (let j = (line[LOWER] ? line[LOWER][LINES].length : 0); j < group.maxLines[1].length; j++) {
							lowerText += "<br><b>　</b>";
						}
						// 아랫줄 있으면 넣기
						if (line[LOWER]) {
							lowerText += "<br>" + line[LOWER][TEXT];
						}
						// RUBY 태그 높이 맞춰야 하면 넣기
						lowerText = lowerText.split(/<br>/gi).slice(1);
						lowerText.forEach((t, j) => {
							if (group.maxLines[1][j]) {
								if (t.search(/<ruby>/gi) < 0) {
									lowerText[j] = "<RUBY>" + t + "<RT>　</RT></RUBY>";
								}
							}
						});
						text += "<br>" + lowerText.join("<br>");
						lines.push(text);
							
					} else if (line[LOWER]) {
						// 아랫줄만 있을 때
						lines.push(line[LOWER][TEXT]);
							
					} else {
						// 그룹 내에서 둘 다 없을 수는 없음
					}
				}
				if (line[ETIME] < 35999999) {
					let syncLine = getSyncLine(lastSync = line[ETIME], line[ETYPE]);
					if (i < group.lines.length - 1 && !syncLine.endsWith("\t\t>")) {
						// 결합 시 임시 중간 싱크로 처리, 다중 결합 시 그룹화
						syncLine = syncLine.substring(0, syncLine.length - 1) + "\t\t>";
					}
					lines.push(syncLine);
				} else {
					lastSync = 0;
				}
			});
		});
		if (lastSync) {
			lines.push("&nbsp;");
		}
		if (window.log) log("combine end", funcFrom);
		
		return lines;
	}
}

SmiFile.textToHolds = (text) => {
	const funcFrom = window.log ? log("textToHolds start") : 0;
	
	const texts = text.replaceAll("\r\n", "\n").split("\n<!-- Hold=");
	let holds = [{ text: texts[0] }];
	for (let i = 1; i < texts.length; i++) {
		const hold = texts[i];
		const begin = hold.indexOf("\n");
		const end = hold.indexOf("-->");
		if (begin < 0 || end < 0) {
			holds[0].text += "\n<!-- Hold=" + hold;
			continue;
		}
		// Hold 내용물 뒤에 뭐가 더 붙어있을 경우
		if (end < hold.length - 3) {
			holds[0].text += hold.substring(end + 3);
		}
		let name = hold.substring(0, begin).trim();
		let pos = 1;
		const index = name.indexOf("|");
		if (index) {
			try {
				pos = Number(name.substring(0, index));
			} catch (e) {
				console.log(e);
			}
			name = name.substring(index + 1);
		}
		holds.push({
				pos: pos
			,	name: name
			,	text: hold.substring(begin, end).trim().replaceAll("-​-", "--").replaceAll("<​", "<").replaceAll("​>", ">")
		});
	}
	
	// SMI 파일 역정규화
	const normalized = new SmiFile(holds[0].text).antiNormalize();
	normalized[0].pos = 0;
	normalized[0].name = "메인";
	
	// 내포 홀드를 뒤쪽에 추가해 선택기가 위로 올라오도록 함
	const exportedHoldsLength = holds.length;
	holds[0] = normalized[0];
	holds.push(...normalized.slice(1));
	
	{	// footer 정보 확인
		let footer = holds[0].footer;
		{	// 메인 홀드 ASS 변환용 스타일
			footer = footer.split("\n<!-- Style\n"); // <!-- Style 여러 번 있는 경우는 오류로, 상정하지 않음
			if (footer.length > 1) {
				const commentEnd = footer[1].indexOf("\n-->");
				if (commentEnd > 0) {
					holds[0].style = SmiFile.parseStyle(footer[1].substring(0, commentEnd).trim());
					holds[0].style.follow = "";
					footer = footer[0] + footer[1].substring(commentEnd + 4); // 뒤에 추가로 주석 남아있을 수 있음
				} else {
					footer = footer[0]; // 닫는 태그 없으면 군더더기로 간주해 제거
				}
			} else {
				footer = footer[0];
			}
			if (!holds[0].style) {
				holds[0].style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
				holds[0].style.follow = "setting";
			}
		}
		{	// ASS 추가 스크립트
			footer = footer.split("\n<!-- ASS\n"); // <!-- ASS 여러 번 있는 경우는 오류로, 상정하지 않음
			if (footer.length > 1) {
				const commentEnd = footer[1].indexOf("\n-->");
				if (commentEnd > 0) {
					holds[0].ass = footer[1].substring(0, commentEnd).trim();
					footer = footer[0] + footer[1].substring(commentEnd + 4); // 뒤에 추가로 주석 남아있을 수 있음
				} else {
					footer = footer[0]; // 닫는 태그 없으면 군더더기로 간주해 제거
				}
			} else {
				footer = footer[0];
			}
		}
		{	// Automation 정보
			const footers = footer.split("\n<!-- Automation|");
			if (footers.length > 1) {
				const automations = holds[0].automations = [];
				for (let i = 1; i < footers.length; i++) {
					const commentEnd = footers[i].indexOf("\n-->");
					if (commentEnd > 0) {
						const lines = footers[i].substring(0, commentEnd).trim().split("\n");
						automations.push({
								target: lines[0]
							,	script: lines.slice(1).join("\n")
						});
						if (i == footers.length - 1) {
							footer = footers[0] + footers[i].substring(commentEnd + 4); // 뒤에 추가로 주석 남아있을 수 있음
						}
					}
				}
			}
		}
		{	// 프레임 시간
			footer = footer.split("\n<!-- FS\n"); // <!-- FS 여러 번 있는 경우는 오류로, 상정하지 않음
			if (footer.length > 1) {
				const commentEnd = footer[1].indexOf("\n-->");
				if (commentEnd > 0) {
					try {
						const lines = footer[1].substring(0, commentEnd).split("\n");
						if (lines.length > 0) {
							const fs = holds[0].fs = [0];
							const ftfs = new Uint16Array(Uint8Array.fromBase64(lines[0].trim()).buffer);
							let last = 0;
							ftfs.forEach((ftf) => {
								last += ftf;
								fs.push(last);
							});
						}
						if (lines.length > 1) {
							const fs = holds[0].kfs = [0];
							const ftfs = new Uint16Array(Uint8Array.fromBase64(lines[1].trim()).buffer);
							let last = 0;
							ftfs.forEach((ftf) => {
								last += ftf;
								fs.push(last);
							});
						}
						footer = footer[0] + footer[1].substring(commentEnd + 4); // 뒤에 추가로 주석 남아있을 수 있음
					} catch (e) {
						console.log(e);
						footer = footer[0];
					}
				} else {
					footer = footer[0]; // 닫는 태그 없으면 군더더기로 간주해 제거
				}
			} else {
				footer = footer[0];
			}
		}
		holds[0].footer = footer;
	}
	holds[0].text = holds[0].toText().trim();
	
	for (let i = exportedHoldsLength; i < holds.length; i++) {
		// 내포된 홀드는 종료싱크가 빠졌을 수 있음
		const hold = holds[i];
		if (hold.next && !hold.body[hold.body.length - 1].isEmpty()) {
			hold.body.push(new Smi(hold.next.start, hold.next.syncType, "&nbsp;"));
		}
		holds[i].text = hold.toText().trim();
		
		// 출력 선택 확인
		const names = holds[i].name.split("|");
		let output = 3;
		if (names.length > 1) {
			holds[i].name = names[0];
			output = Number(names[1]);
		}
		// 홀드 스타일: antiNormalize 단계에서 가져옴
		let style = holds[i].style;
		if (output & 0b100) {
			style.follow = "main";
			style.output = output & 0b11;
		} else {
			style.output = output;
		}
	}
	for (let i = 1; i < exportedHoldsLength; i++) {
		const hold = new SmiFile(holds[i].text).antiNormalize()[0];
		let text = (holds[i].text = hold.toText().trim());
		let lines = text.split("\n");
		
		// 출력 선택 확인
		const names = holds[i].name.split("|");
		let output = 3;
		if (names.length > 1) {
			holds[i].name = names[0];
			output = Number(names[1]);
		}
		// 홀드 스타일: header 확인
		{	let style = null;
			if ((lines[0] == "<!-- Style") && (lines[2] == "-->")) {
				style = SmiFile.parseStyle(lines[1].trim());
				text = (lines = lines.slice(3)).join("\n");
			} else {
				style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
				style.follow = "setting";
			}
			if (output & 0b100) {
				style.follow = "main";
				style.output = output & 0b11;
			} else {
				style.output = output;
			}
			holds[i].style = style;
		}
		holds[i].text = text;
	}
	
	if (window.log) log("textToHolds end", funcFrom);
	
	return holds;
}

SmiFile.holdsToParts = (origHolds, withNormalize=true, withCombine=true, withComment=1) => {
	// withComment: 원래 true/false였는데
	// 1: true / 0: false / -1: Jamaker 전용 싱크 표시 같은 것까지 제거하도록 변경
	// 2: jmk 저장 시 <P> 태그 제외
	// 3: jmk 저장 시 싱크 태그도 삭제, 구분자와 숫자만 남김
	const jmk = (withComment >= 2) ? withComment - 1 : 0;
	
	const funcFrom = window.log ? log("holdsToParts start") : 0;
	
	const result = [];
	let logs = [];
	let originBody = [];
	
	const main = new SmiFile(origHolds[0].text);
	if (withComment > 0) {
		// 메인 홀드 스타일 저장
		const hold = origHolds[0];
		if (!hold.style.follow) {
			const style = SmiFile.toSaveStyle(hold.style, true);
			if (style) {
				main.footer += `\n<!-- Style\n${style}\n-->`;
			}
		}
	}
	
	withCombine = withCombine && origHolds.length > 1;
	
	{	// 시작 시간 순으로 저장
		const holdsWithoutMain = origHolds.slice(1);
		holdsWithoutMain.sort((a, b) => {
			return a.start - b.start;
		});
		
		// 홀드 결합 대상 확인
		const imports = [];
		holdsWithoutMain.forEach((hold, hi) => {
			const holdText = hold.text;
			let text = holdText;
			if (jmk) {
				// jmk 저장 시 <P> 태그 제외
				text = new SmiFile(text).toText(jmk);
			}
			hold.exportName = hold.name;
			if (hold.style) {
				if (!hold.style.follow) {
					const style = SmiFile.toSaveStyle(hold.style);
					if (style) {
						text = `<!-- Style\n${style}\n-->\n` + text;
					}
				}
				const output = Number(hold.style.output) + (hold.style.follow == "main" ? 4 : 0);
				if (output != 3) {
					// 출력 선택
					hold.exportName += "|" + output;
				}
			}
			result[hold.resultIndex = (hi + 1)] = `<!-- Hold=${hold.pos}|${hold.exportName}\n${text.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-")}\n-->`;
			hold.imported = false;
			hold.afterMain = false;
			
			// SMI 출력 제외 홀드면 결합 대상에서 제외하고 완료 처리
			if (hold.style && !(hold.style.output & 0x01)) {
				hold.imported = true;
				return;
			}
			
			if (withComment <= 0) {
				// export인 경우엔 내포 홀드 처리 필요 없음
				return;
			}
			
			// 홀드 위치가 1 또는 -1인 경우에만 내포 홀드 여부 확인
			if ((hold.pos > 1) || (hold.pos < -1)) {
				return;
			}
			
			if (hold.style) {
				// 스타일 적용 필요하면 내포 홀드 처리하지 않음
				const style = hold.saveStyle = SmiFile.toSaveStyle(hold.style);
				if (style) {
					// ASS용 스타일은 내포 홀드 처리함. SMI용 스타일이 적용된 경우만 제외
					if (hold.style.PrimaryColour != "#FFFFFF") return;
					if (hold.style.Italic   ) return;
					if (hold.style.Underline) return;
					if (hold.style.StrikeOut) return;
				}
			}
			
			// 내용물 없으면 내포 홀드 아님
			const holdBody = new SmiFile(holdText).body;
			if (holdBody.length == 0) {
				return;
			}
			if (!hold.end) {
				hold.end = holdBody[holdBody.length - 1].start;
			}
			
			if (main.body.length) {
				// 메인 홀드보다 뒤에 있는지 확인
				const i = main.body.length;
				const lastLine = main.body[i - 1];
				if ((lastLine.start <= hold.start) && lastLine.isEmpty()) {
					hold.afterMain = true;
					if (withCombine) {
						let hasImport = false;
						for (let j = 0; j < imports.length; j++) {
							const imported = imports[j];
							if (imported[0] == i) {
								// 기존 내포 홀드와 겹치면 내포 홀드 불가능
								if (hold.start < imported[1].end) {
									hasImport = true;
									break;
								}
							}
						}
						if (!hasImport) {
							// 내포 홀드는 결합 대상에서 제외
							imports.push([i, hold, holdBody]);
							result[hold.resultIndex] = "";
							hold.imported = true;
						}
					}
				}
				if (withCombine && !hold.imported) {
					for (let i = 0; i < main.body.length; i++) {
						const line = main.body[i];
						if (hold.start < line.start) {
							if (hold.end <= line.start) {
								if ((i == 0) || main.body[i - 1].isEmpty()) {
									let hasImport = false;
									for (let j = 0; j < imports.length; j++) {
										const imported = imports[j];
										if (imported[0] == i) {
											// 기존 내포 홀드와 겹치면 내포 홀드 불가능
											if (hold.start < imported[1].end) {
												hasImport = true;
												break;
											}
										}
									}
									if (!hasImport) {
										// 내포 홀드는 결합 대상에서 제외
										imports.push([i, hold, holdBody]);
										result[hold.resultIndex] = "";
										hold.imported = true;
									}
								}
							}
							break;
						}
					}
				}
				
			} else {
				// 메인 홀드가 비어있음
				hold.afterMain = true;
				
				if (withCombine) {
					// 메인 홀드 없으면 서로 겹치지만 않으면 내포 홀드 처리
					// TODO: 둘 중 하나가 다른 하나에 이중 내포 되는 경우 처리 필요?
					
					let hasImport = false;
					for (let j = 0; j < imports.length; j++) {
						if (hold.start < imports[j][1].end) {
							hasImport = true;
							break;
						}
					}
					if (!hasImport) {
						// 내포 홀드는 결합 대상에서 제외
						imports.push([0, hold, holdBody]);
						result[hold.resultIndex] = "";
						hold.imported = true;
					}
				}
			}
		});
		// 내포 홀드 처리
		let lastStart = 35999999;
		for (let i = imports.length - 1; i >= 0; i--) {
			const index = imports[i][0];
			const hold = imports[i][1];
			const importBody = imports[i][2];
			const removePrev = (index > 0 && main.body[index - 1].start == hold.start);
			let holdEnd = hold.end;
			if (index < main.body.length) {
				if (hold.end == main.body[index].start) {
					importBody.pop();
				}
			}
			if (hold.afterMain && (holdEnd < lastStart)) {
				// 메인 홀드보다 뒤쪽에 독립된 경우, 종료싱크를 잡아주기 위해 +1
				holdEnd++;
			}
			lastStart = hold.start;
			
			if (withComment > 0) {
				importBody[0].text = `<!-- End=${holdEnd}\nHold=${hold.pos}|${hold.exportName}`
					+ (hold.saveStyle ? "\n" + hold.saveStyle : "")
					+ "\n-->\n" + importBody[0].text;
			}
			main.body = main.body.slice(0, (removePrev ? index - 1 : index)).concat(importBody).concat(main.body.slice(index));
		}
	}
	
	// 정규화 등 작업
	if (withNormalize) {
		const normalized = main.normalize((withComment > 0) && !withCombine);
		originBody = normalized.origin;
		logs = normalized.logs;
	} else {
		if (origHolds.length > 1) {
			originBody = main.body.slice(0, main.body.length);
		}
	}
	
	if (withCombine) {
		// 메인에 가까운 걸 먼저 작업해야 함
		// 단, 아래쪽부터 쌓아야 함
		const holds = origHolds.slice(0);
		holds.sort((a, b) => {
			let aPos = a.viewPos ?? a.pos;
			let bPos = b.viewPos ?? b.pos;
			if (aPos < 0 && bPos > 0) return -1;
			if (aPos > 0 && bPos < 0) return 1;
			aPos = Math.abs(aPos);
			bPos = Math.abs(bPos);
			if (aPos < bPos) return -1;
			if (aPos > bPos) return 1;
			return 0;
		});
		
		const holdSmis = [];
		for (let hi = 1; hi < holds.length; hi++) {
			const hold = holds[hi];
			if (hold.imported) {
				continue;
			}
			const holdText = hold.text;
			let text = holdText;
			if (hold.style) {
				const style = (typeof hold.style == "string") ? hold.style : SmiFile.toSaveStyle(hold.style);
				if (style) {
					text = `<!-- Style\n${style}\n-->\n` + text;
				}
			}
			const smi = holdSmis[hi] = new SmiFile(text);
			if (withNormalize) {
				smi.normalize(false);
			}
			{	// 실질 내용물 없으면 공백으로 변환 후 처리
				smi.body.forEach((item) => {
					let syncText = item.text;
					if (syncText.startsWith("<!--")) {
						const endComment = syncText.indexOf("-->");
						if (endComment > 0) {
							syncText = syncText.substring(endComment + 3).trim();
						}
					}
					if (syncText.replaceAll("&nbsp;", "").trim().length == 0) {
						item.text = "&nbsp;";
					}
				});
			}
			
			if (smi.body.length == 0) {
				continue;
			}
			
			// 메인에서 홀드와 겹치는 영역 찾기
			let mainBegin = 0;
			let mainEnd = 0;
			{
				const start = smi.body[0].start;
				for (let i = 0; i <= main.body.length; i++) {
					if (i == main.body.length) {
						mainBegin = i;
						break;
					}
					if (main.body[i].start >= start) {
						break;
					}
					mainBegin = i;
				}
				if (mainBegin == main.body.length) {
					// 홀드 전체가 메인보다 뒤에 있음
					// 위쪽 내포 홀드에서 처리돼서 여기 올 일 없어졌을 듯 <- 스타일 넣으면서 생겼을 듯?
					main.body = main.body.concat(smi.body);
					continue;
				}
				if (main.body[mainBegin].isEmpty()) {
					mainBegin++;
				} else {
					// 중간 싱크는 함께 결합돼야 함
					while (mainBegin >= 0) {
						if ((main.body[mainBegin].syncType == SyncType.inner)
							|| (main.body[mainBegin].syncType == SyncType.combinedNormal)
							|| (main.body[mainBegin].syncType == SyncType.combinedFrame)
							|| (main.body[mainBegin].syncType == SyncType.combinedInner)
						) {
							mainBegin--;
						} else {
							break;
						}
					}
				}
				
				mainEnd = mainBegin;
				const last = smi.body[smi.body.length - 1];
				let isEnded = last.isEmpty();
				if (!isEnded) {
					// 미완성 자막인 경우 과도한 결합 발생
					// 마지막 대사가 5줄 넘어가면 미완성본으로 간주하고 종료 싱크로 처리, 결합 대상에서 제외
					isEnded = (last.text.split("\n").length > 5);
				}
				if (isEnded) {
					// 마지막 싱크가 종료 싱크일 경우 결합 범위 찾기
					const end = last.start;
					for (; mainEnd < main.body.length; mainEnd++) {
						if (main.body[mainEnd].start > end) {
							break;
						}
					}
				} else {
					// 대사가 남은 채 끝날 경우 끝까지 결합
					mainEnd = main.body.length;
				}
				if (mainEnd == 0) {
					// 홀드 전체가 메인보다 앞에 있음
					// 위쪽 내포 홀드에서 처리돼서 여기 올 일 없어졌을 듯 <- 스타일 넣으면서 생겼을 듯?
					main.body = smi.body.concat(main.body);
					continue;
				}
			}
			
			// 홀드 결합
			const sliced = new SmiFile();
			sliced.body = main.body.slice(mainBegin, mainEnd);
			
			const slicedText = sliced.toText(jmk).trim();
			const combineText = smi.toText(jmk).trim();
			const combined = new SmiFile(((hold.pos < 0) ? Combine.combine(slicedText, combineText) : Combine.combine(combineText, slicedText)).join("\n"));
			// 원칙상 normalized.result를 다뤄야 맞을 것 같지만...
			main.body = main.body.slice(0, mainBegin).concat(combined.body).concat(main.body.slice(mainEnd));
		}
		
		{	// 최종본에서 그룹 단위 윗줄 채워주기
			let begin = 0;
			let maxLine = 0;
			main.body.forEach((smi, i) => {
				const line = smi.text.split("<br>").length;
				if (smi.syncType == SyncType.combinedNormal
				 || smi.syncType == SyncType.combinedFrame
				 || smi.syncType == SyncType.combinedInner) {
					maxLine = Math.max(maxLine, line);
					
				} else {
					const end = i;
					if (end - begin > 1) {
						for (let j = begin; j < end; j++) {
							const item = main.body[j];
							const add = maxLine - item.text.split("<br>").length;
							for (let k = 0; k < add; k++) {
								item.text = "<b>　</b><br>" + item.text;
							}
						}
					}
					
					maxLine = line;
					begin = i;
				}
			});
		}
		
		// 임시 중간 싱크 정상화
		main.body.forEach((smi) => {
			/*
			if (smi.syncType == SyncType.combinedNormal) {
				smi.syncType = SyncType.normal;
			} else if (smi.syncType == SyncType.combinedFrame) {
				smi.syncType = SyncType.frame;
			} else if (smi.syncType == SyncType.combinedInner) {
				smi.syncType = SyncType.inner;
			}
			*/
			// 결합 후엔 임시 중간 싱크는 모두 중간 싱크로 처리
			if (smi.syncType == SyncType.combinedNormal
			 || smi.syncType == SyncType.combinedFrame
			 || smi.syncType == SyncType.combinedInner) {
				smi.syncType = SyncType.inner;
			}
		});
		
		// 프레임 단위로 볼 때 싱크 뭉친 부분 확인
		if (Subtitle.video.fs.length) {
			const fs = Subtitle.video.fs;
			let next = null;
			for (let i = main.body.length - 1; i > 0; i--) {
				const smi = main.body[i];
				if (next) {
					if (next.syncType == SyncType.frame) {
						// 1프레임 미만 중간싱크로 인해 화면싱크가 밀리는지 확인
						const startIndex = Subtitle.findSyncIndex(smi .start, fs);
						const endIndex   = Subtitle.findSyncIndex(next.start, fs);
						if (endIndex != null && startIndex == endIndex) {
							// 현재 대사 건너뛰기
							main.body.splice(i, 1);
							continue;
						}
					}
				}
				next = smi;
			}
		}
		
		if (withComment > 0) {
			// 홀드 결합 있을 경우 주석처리 재계산
			logs = [];
			let oi = 0;
			let ni = 0;
			
			while ((oi < originBody.length) && (ni < main.body.length)) {
				if (originBody[oi].start == main.body[ni].start) {
					if (originBody[oi].text == main.body[ni].text) {
						oi++;
						ni++;
						continue;
					} else if (originBody[oi].isEmpty() && main.body[ni].isEmpty()) {
						// 파트 구분 등을 위해 의도적으로 &nbsp; 2개 넣거나 한 경우가 있음
						// 결합 결과가 아닌 원본대로 넣어, 불필요한 주석 생성 방지
						main.body[ni].text = originBody[oi].text;
						oi++;
						ni++;
						continue;
					} else if (originBody[oi].text.startsWith("<!--")) {
						const commentEnd = originBody[oi].text.indexOf("-->\n");
						if (commentEnd > 4 && originBody[oi].text.substring(commentEnd + 4) == main.body[ni].text) {
							// 주석 때문에 다르게 나온 거면 원본대로 넣어, 불필요한 주석 생성 방지 
							main.body[ni].text = originBody[oi].text;
							oi++;
							ni++;
							continue;
						}
					}
				}
				
				// 변환결과가 원본과 동일하지 않은 범위 찾기
				const newLog = {
						from: [oi, originBody.length]
					,	to  : [ni, main.body.length]
					,	start: main.body[ni].start
					,	end: 35999999
				};
				while ((oi < originBody.length) && (ni < main.body.length)) {
					if (originBody[oi].start < main.body[ni].start) {
						oi++;
						continue;
					}
					if (originBody[oi].start > main.body[ni].start) {
						ni++;
						continue;
					}
					if (originBody[oi].text != main.body[ni].text) {
						oi++;
						ni++;
						continue;
					}
					// 싱크-내용 모두 동일한 곳 찾음
					newLog.from[1] = oi;
					newLog.to  [1] = ni;
					newLog.end = main.body[ni].start;
					break;
				}
				if ((newLog.start == newLog.end) // 의도대로라면 여길 들어오는 건 연속 공백싱크인 경우뿐임
				 && (newLog.from[0] > 0)
				 && (newLog.to  [0] > 0)
				) {
					const oPrev = originBody[newLog.from[0] - 1];
					const nPrev = main.body [newLog.to  [0] - 1];
					if (oPrev.start == nPrev.start && oPrev.text == nPrev.text) {
						newLog.start = oPrev.start;
						newLog.from[0] = newLog.from[0] - 1;
						newLog.to  [0] = newLog.to  [0] - 1;
					}
				}
				logs.push(newLog);
			}
			// 메인 홀드에 없는 내용만 남음
			if (ni < main.body.length) {
				logs.push({
						from: [oi, oi]
					,	to  : [ni, main.body.length]
					,	start: main.body[ni].start
					,	end  : main.body[main.body.length - 1].start + 1
				});
			}
			
			const origin = new SmiFile();
			logs.forEach((log) => {
				if (!log.end) {
					if (log.from[1] < originBody.length - 1) {
						log.end = originBody[log.from[1]].start;
					} else {
						log.end = 35999999;
					}
				}
				origin.body = originBody.slice(log.from[0], log.from[1]);
				let comment = origin.toText(jmk).trim();
				
				main.body[log.to[0]].text = `<!-- End=${log.end}\n${ comment.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-") }\n-->\n` + main.body[log.to[0]].text;
			});
		}
	}
	
	if (withComment > 0) {
		for (let i = 1; i < result.length; i++) {
			if (result[i].length == 0) {
				result.splice(i--, 1);
			}
		}
		
	} else {
		if (withComment < 0) {
			// export 속성 제거
			main.header = main.header.replace(/<sami( [^>]*)*>/gi, "<SAMI>");
			main.body.forEach((smi) => {
				// 싱크 타입 제거
				smi.syncType = SyncType.normal;
				
				// ASS 변환용 속성 제거
				const attrs = smi.toAttrs();
				attrs.forEach((attr) => {
					attr.ass = null;
				});
				// ASS 변환용 주석 제거
				if (attrs[0].comment?.startsWith("<!-- ASS")) {
					attrs[0].comment = null;
				}
				
				// SMI 재구성
				smi.fromAttrs(attrs, true);
				if (!smi.text.trim()) {
					smi.text = "&nbsp;";
				}
			});
		}
		main.body.forEach((smi) => {
			smi.text = smi.text.replaceAll("\n", "");
		});
		result.length = 1;
	}
	result[0] = main;
	
	if (window.log) log("holdsToParts end", funcFrom);
	
	return result;
}
SmiFile.holdsToTexts = (holds, withNormalize=true, withCombine=true, withComment=1) => {
	const parts = SmiFile.holdsToParts(holds, withNormalize, withCombine, withComment);
	if (withComment >= 2) {
		withComment--;
	} else if (withComment == 1) {
		withComment = 0;
	}
	parts[0] = parts[0].toText(withComment);
	return parts;
}
SmiFile.holdsToText = (holds, withNormalize=true, withCombine=true, withComment=1, additional="", withFs=false, withKfs=false, assHold=null, automations=null) => {
	if (Subtitle.video.fs.length && withFs) {
		// 프레임 싱크 함께 저장
		// TODO: smi/ass 저장 로직에서 필요한 싱크를 받아오고 싶은데, 그러면 저장 순서가 꼬임
		//       지금은 조금 넘치더라도 필요한 분량 이상으로 포함해 저장하도록 구현 
		let fs = [];
		holds.forEach((hold) => {
			let last = { index: 0, text: "" };
			let lastAssTexts = [];
			const smis = new SmiFile(hold.text).body;
			smis.forEach((smi, j) => {
				const index = Subtitle.findSyncIndex(smi.start);
				if ((last.text.indexOf("fade"  ) > 0)
				 || (last.text.indexOf("flow"  ) > 0)
				 || (last.text.indexOf("typing") > 0)
				 || (last.text.indexOf("shake" ) > 0)
				 || (last.text.indexOf("\\shifts") > 0) // ASS \shifts
				) { // 싱크 분할 필요한 동작이 들어간 경우, 해당 범위의 모든 싱크 저장
					// 정확한 문법 체크를 안 해서 과도하게 들어갈 싱크는 얼마 되지 않을 것... 영어 자막이면 몰라도
					for (let i = last.index + 1; i <= index; i++) {
						fs.push(Subtitle.video.fs[i]);
					}
				} else {
					if (index > 0) fs.push(Subtitle.video.fs[index - 1]);
					fs.push(Subtitle.video.fs[index]);
				}
				last = {
						index: index
					,	text: smi.text.toLowerCase()
				};
				
				// ASS 싱크 확장 고려
				let assTexts = [];
				if (smi.text.startsWith("<!-- ASS")) {
					const commentEnd = smi.text.indexOf("-->");
					if (commentEnd > 0) {
						const assCmTexts = smi.text.substring(8, commentEnd).replaceAll("\t", "\n").replaceAll("\n ", "").split("\n");
						smi.text = smi.text.substring(commentEnd + 3).trim();
						for (let j = 0; j < assCmTexts.length; j++) {
							const assLine = assCmTexts[j].trim();
							if (assLine == "") {
								continue;
							}
							if (assLine == "END" || assLine == "X") {
								break;
							}
							if (assLine == "[LAST]") {
								assTexts.push(...lastAssTexts);
								continue;
							}
							assTexts.push(assLine);
						}
					}
				}
				if (assTexts.length == 0) return;
				lastAssTexts = assTexts;
				
				// ASS 싱크 확장 확인
				assTexts.forEach((assText) => {
					let ass = assText.split(",");
					if (ass.length < 5) return;
					if (!isFinite(ass[0])) return;
					
					if (ass[1] == "") { // span 형식
						const withShifts = (assText.indexOf("\\shifts") > 0)
						               || (smi.text.indexOf("\\shifts") > 0); // [TEXTxx] 고려
						
						// [Layer, -, span, Style, Text]
						if (ass[3].endsWith(")")) {
							let ass2 = ass[2].split("(");
							let ass3 = ass[3].split(")");
							if (ass2.length == 2
							 && isFinite(ass2[0])
							 && isFinite(ass2[1])
							 && isFinite(ass3[0])
							) {
								// [Layer, -, span(add, add), Style, Text]
								const span = Number(ass2[0]);
								const add1 = Number(ass2[1]);
								const add2 = Number(ass3[0]);
								
								let from = Subtitle.findSyncIndex(smi.start + add1);
								if (from > 0) fs.push(Subtitle.video.fs[from - 1]);
								fs.push(Subtitle.video.fs[from]);
								
								if (smis.length > (j + span)) {
									const to = Subtitle.findSyncIndex(smis[j + span].start + add2);
									if (withShifts) {
										// \shifts 태그는 span 범위의 중간 싱크가 모두 있어야 함
										// 현재 싱크 범위는 다음 루프에서도 넣어주므로, span된 뒤쪽만 여기서 추가함
										// ... 사실 \shifts 태그를 add 값이랑 같이 쓰는 경우는 없을 듯
										from = Subtitle.findSyncIndex(smis[j + 1].start);
										for (let index = from; index <= to; index++) {
											fs.push(Subtitle.video.fs[index]);
										}
									} else {
										fs.push(Subtitle.video.fs[to - 1]);
										fs.push(Subtitle.video.fs[to]);
									}
								}
							}
						} else {
							const span = isFinite(ass[2]) ? Number(ass[2]) : 1;
							if (span > 1 && withShifts) {
								// \shifts 태그는 span 범위의 중간 싱크가 모두 있어야 함
								// 현재 싱크 범위는 다음 루프에서도 넣어주므로, span된 뒤쪽만 여기서 추가함
								if (smis.length > (j + span)) {
									let from = Subtitle.findSyncIndex(smis[j + 1].start);
									let to = Subtitle.findSyncIndex(smis[j + span].start);
									for (let index = from; index < to; index++) {
										fs.push(Subtitle.video.fs[index]);
									}
								}
							}
						}
					} else if (isFinite(ass[1]) && isFinite(ass[2])) { // add 형식
						// [Layer, addStart, addEnd, Style, Text]
						// [Layer, addStart, -, Style, Text]
						// \shifts 태그를 add 값이랑 같이 쓰는 경우는 없다고 가정
						const addStart = Number(ass[1]);
						{
							const index = Subtitle.findSyncIndex(smi.start + addStart);
							if (index > 0) fs.push(Subtitle.video.fs[index - 1]);
							fs.push(Subtitle.video.fs[index]);
							fs.push(Subtitle.video.fs[index + 1]);
						}
						const addEnd = ass[2].length ? Number(ass[2]) : addStart; // addEnd 비었으면 addStart 값 같이 사용
						{
							// addEnd가 +로 시작했으면 시작 싱크 기준
							let end = smi.start;
							if (!ass[2].startsWith("+")) {
								if (smis.length <= j + 1) return;
								// assEnd가 그냥 숫자면 종료 싱크 기준
								end = smis[j + 1].start;
							}
							const index = Subtitle.findSyncIndex(end + addEnd);
							if (index > 0) fs.push(Subtitle.video.fs[index - 1]);
							fs.push(Subtitle.video.fs[index]);
							fs.push(Subtitle.video.fs[index + 1]);
						}
					}
				});
			});
		});
		if (assHold) {
			assHold.assEditor.syncs.forEach((sync) => {
				let index = Subtitle.findSyncIndex(sync.start);
				if (index > 0) fs.push(Subtitle.video.fs[index - 1]);
				fs.push(Subtitle.video.fs[index]);
				
				index = Subtitle.findSyncIndex(sync.end);
				if (index > 0) fs.push(Subtitle.video.fs[index - 1]);
				fs.push(Subtitle.video.fs[index]);
			});
		}
		fs.push(Subtitle.video.fs[Subtitle.video.fs.length - 1]); // 마지막 싱크는 무조건 추가해서 계산 범위 넘치지 않도록 함
		(fs = [...new Set(fs)]).sort((a, b) => { return a - b; }); // 중복 제외 후 정렬
		
		if (automations && automations.length) {
			automations.forEach((automation) => {
				additional += `\n<!-- Automation|${automation.target}\n${automation.script}\n-->`;
			});
		}
		
		// 프레임값 대신 프레임 간격을 16비트 정수로 저장
		const ftfs = [];
		{	let last = 0;
			fs.forEach((f) => {
				let ftf = f - last;
				if (ftf == 0) return;
				if (ftf > 65535) { // 싱크 간격이 65535ms를 넘어갈 경우 - 대사가 적으면 있을 수 있음
					while (ftf > 98303) {
						ftfs.push(65535);
						ftf -= 65535;
					}
					ftfs.push(32768);
					ftf -= 32768;
				}
				ftfs.push(ftf);
				last = f;
			});
		}
		additional += "\n<!-- FS\n" + new Uint8Array(new Uint16Array(ftfs).buffer).toBase64();
		if (withKfs) {
			const ktfs = [];
			{	let last = 0;
				Subtitle.video.kfs.forEach((f) => {
					let ftf = f - last;
					if (ftf == 0) return;
					if (ftf > 65535) { // 키프레임 간격이 65535ms를 넘어갈 경우 - 어지간해선 존재하지 않는데, Philosophy 얘넨 있을 수 있음[..]
						while (ftf > 98303) {
							ftfs.push(65535);
							ftf -= 65535;
						}
						ftfs.push(32768);
						ftf -= 32768;
					}
					ktfs.push(ftf);
					last = f;
				});
			}
			additional += '\n' + new Uint8Array(new Uint16Array(ktfs).buffer).toBase64();
		}
		additional += "\n-->";
	}
	return SmiFile.holdsToTexts(holds, withNormalize, withCombine, withComment).join("\n") + additional;
}
SmiFile.partsToText = (parts, jmk=0) => {
	parts[0] = parts[0].toText(jmk);
	return parts.join("\n");
}

SmiFile.holdsToAss = function(holds, appendParts=[], appendStyles=[], appendEvents=[], playResX=1920, playResY=1080, orderByEndSync=false) {
	const funcSince = window.log ? log("holdsToAss start") : 0;
	
	playResX = isFinite(playResX) ? Number(playResX) : 1920;
	playResY = isFinite(playResY) ? Number(playResY) : 1080;
	const assFile = new AssFile(null, playResX, playResY);
	
	// 스타일/이벤트는 뺐다가
	const assStyles = assFile.getStyles();
	const assEvents = assFile.getEvents();
	assFile.parts.length = 1;
	// ASS 홀드 추가 스크립트 먼저 추가하고
	appendParts.forEach((part) => {
		if (part.name == "Aegisub Project Garbage") {
			if (!Subtitle.video.path || !Subtitle.video.path.endsWith(part.get("Video File"))) {
				// 현재 열려있는 동영상 기준이 아닐 경우 불필요한 정보이므로 제외
				return;
			}
		}
		assFile.parts.push(part);
	});
	// 뒤쪽에 다시 추가
	assFile.parts.push(assStyles);
	assFile.parts.push(assEvents);
	
	// ASS 홀드에서 추가한 내용 먼저 추가
	assEvents.body.push(...appendEvents);
	
	const syncs = [];
	const styles = {};
	
	holds.forEach((hold, h) => {
		// SMI 전용 홀드에서도 ASS 변환 주석은 동작하도록 함
		const name = (h == 0 || hold.style.follow == "main") ? "Default" : hold.name;
		let style = hold.style;
		if (style.follow == "main") {
			style = (holds[0].follow == "setting") ? Subtitle.DefaultStyle : holds[0].style;
		} else if (style.follow == "setting") {
			style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
			style.output = hold.style.output;
		}
		
		if (styles[name]) {
			// 이미 추가한 스타일은 건너뜀
		} else {
			assFile.addStyle(name, style, hold);
			styles[name] = style;
		}
		
		if (h == 0) {
			// 메인 홀드에서 <title> 확인
			const h0 = hold.smiFile.header.search(/<title>/gi);
			if (h0 > 0) {
				const h1 = hold.smiFile.header.search(/<\/title>/gi);
				if (h1 > 0) {
					const title = hold.smiFile.header.substring(h0 + 7, h1);
					assFile.getInfo().body.push({ key: "Title", value: title });
				}
			}
		}
		
		const smis = hold.smiFile.body;
		
		const assComments = []; // ASS 주석에서 복원한 목록
		const toAssEnds = {};
		let lastAssTexts = [];
		smis.forEach((smi, i) => {
			{	// 앞에서 나온 ASS 형태에 종료싱크 채워주기
				const toAssEnd = toAssEnds[i];
				if (toAssEnd) {
					toAssEnd.forEach((item) => {
						if (item.end) return;
						item.end = smi.start + item.addEnd;
					});
				}
			}
			let smiText = smi.text.replaceAll("\t", "\n"); // 스크립트 내의 탭문자는 줄바꿈과 동일시함
			
			let assTexts = [];
			// 'END\n-->' 대신 'END -->', 'X -->' 등의 표현도 사용 가능
			if (smiText.startsWith("<!-- ASS")) {
				const commentEnd = smiText.indexOf("-->");
				if (commentEnd > 0) {
					const assCmTexts = []; let last = -1;
					smiText.substring(8, commentEnd).split("\n").forEach((line) => {
						if (line.startsWith(" ") && last >= 0) {
							assCmTexts[last] += "\n" + line; // 줄바꿈 문법을 ASS 변환 시엔 없애더라도, 역반영 시 유지하려면 기억은 하고 있어야 함
						} else {
							last = assCmTexts.length;
							if (line == "[LAST]") {
								assCmTexts.push(...lastAssTexts);
							} else if (line.startsWith("[LAST") && line.endsWith("]")) {
								let index = line.substring(5, line.length - 1);
								if (isFinite(index)) {
									assCmTexts.push(lastAssTexts[Math.floor(Number(index))]);
								}
							} else {
								assCmTexts.push(line);
							}
						}
					});
					smi.originAssComment = smi.text.substring(0, commentEnd + 3);
					smi.origin = smiText = smiText.substring(commentEnd + 3).trim(); // 역반영 시 origin 활용
					for (let j = 0; j < assCmTexts.length; j++) {
						const assLine = assCmTexts[j].trim();
						if (assLine == "") {
							continue;
						}
						if (assLine == "END" || assLine == "X") {
							// ASS 변환 대상 제외
							smi.skip = true;
							// 이후 내용은 있더라도 무시
							break;
						}
						assTexts.push(assLine);
					}
				}
			}
			if (assTexts.length) {
				lastAssTexts = assTexts;
			}
			
			// ASS 주석에 [TEXT] 있을 경우 넣을 내용물 ([SMI]는 후처리 필요해서 빼둠)
			let replacers = [];
			{
				replacers.push({ from: "[TEXT]", to: htmlToText(smiText.replaceAll(/<br>/gi, "\\N"), true) });
				
				Subtitle._tmp.innerHTML = smiText;
				[...Subtitle._tmp.querySelectorAll("font[text]")].forEach((font) => {
					let replaceText = font.getAttribute("ass"); // 내용물 없이 ass 속성을 변수처럼 활용하는 경우
					if (!replaceText) {
						replaceText = htmlToText(font.innerHTML.replaceAll(/<br>/gi, "\\N"), true);
					}
					replacers.push({ from: `[TEXT${font.getAttribute("text")}]`, to: replaceText });
				});
			}
			replacers.forEach((replacer) => {
				let smiText = replacer.to;
				while (smiText.indexOf("\\N　\\N") >= 0) { smiText = smiText.replaceAll("\\N　\\N", "\\N"); }
				while (smiText.indexOf("\\N\\N"  ) >= 0) { smiText = smiText.replaceAll("\\N\\N"  , "\\N"); }
				while (smiText.startsWith("\\N")) { smiText = smiText.substring(2); }
				while (smiText.endsWith("\\N　")) { smiText = smiText.substring(0, smiText.length - 3); }
				while (smiText.endsWith("\\N"  )) { smiText = smiText.substring(0, smiText.length - 2); }
				replacer.to = smiText;
			});
			
			// ASS 주석에서 복원
			assTexts.forEach((assText) => {
				const ass = (() => {
					let replaced = assText;
					replacers.forEach((replacer) => {
						replaced = replaced.replaceAll(replacer.from, replacer.to);
					});
					return replaced.replaceAll("}{", "").replaceAll("\n ", "").replaceAll("\n", "").split(","); // 비태그 줄바꿈은 무시해야 함
				})();
				const item = {
						smi: smi
					,	ass: assText
					,	layer: 0
					,	index: i
					,	span: 1
					,	start: smi.start
					,	end: 0
					,	addEnd: 0
					,	style: name
					,	text: ""
				};
				
				if (isFinite(ass[0])) {
					item.layer = ass[0];
					let type = null;
					
					if (ass.length >= 5) {
						if (ass[1] == "") { // span 형식
							if (ass[2] == "") {
								// [Layer, -, -, Style, Text]
								type = "simple";
								if (ass[3]) item.style = ass[3];
								item.text = ass.slice(4).join(",");
								
							} else if (isFinite(ass[2])) {
								// [Layer, -, span, Style, Text]
								type = "span";
								item.span = Number(ass[2]);
								if (ass[3]) item.style = ass[3];
								item.text = ass.slice(4).join(",");
								
							} else if (ass[3].endsWith(")")) {
								let ass2 = ass[2].split("(");
								let ass3 = ass[3].split(")");
								if (ass2.length == 2
								 && isFinite(ass2[0])
								 && isFinite(ass2[1])
								 && isFinite(ass3[0])
								) {
									// [Layer, -, span(add, add), Style, Text]
									type = "span";
									item.span = Number(ass2[0]);
									item.start += Number(ass2[1]);
									item.addEnd = Number(ass3[0]);
									if (ass[4]) item.style = ass[4];
									item.text = ass.slice(5).join(",");
								}
							}
						} else if (isFinite(ass[1])) { // add 형식
							type = "add";
							const addStart = Number(ass[1]);
							item.start += addStart;
							if (ass[2] == "") {
								// [Layer, addStart, -, Style, Text]
								item.addEnd = addStart;
							} else if (isFinite(ass[2])) {
								// [Layer, addStart, addEnd, Style, Text]
								item.addEnd = Number(ass[2]);
								if (ass[2].startsWith("+")) { // +로 시작할 경우 시작 싱크를 기준으로
									item.end = item.start + item.addEnd;
								}
							} else {
								// [Layer, Style, Text]
								type = "";
							}
							if (type) {
								if (ass[3]) item.style = ass[3];
								item.text = ass.slice(4).join(",");
							}
						}
					}
					if (!type) {
						if (ass.length == 2) {
							// 레이어만 지정한 형식
							// 텍스트에 쉼표가 있으면 쓸 수 없는 안전하지 않은 방식으로, 편의상 허용
							// [Layer, Text]
							item.text = ass.slice(1).join(",");
						} else {
							// 싱크 변형 없이 스타일만 지정한 형식
							// [Layer, Style, Text]
							if (ass[1]) item.style = ass[1];
							item.text = ass.slice(2).join(",");
						}
					}
				} else {
					// 텍스트만 입력: 홀드 스타일을 따라감
					item.text = ass.join(",");
				}
				
				// span만큼 경과한 싱크에 기반해서 종료싱크 부여해야 함
				let toAssEnd = toAssEnds[i + item.span];
				if (toAssEnd == null) {
					toAssEnd = toAssEnds[i + item.span] = [];
				}
				toAssEnd.push(item);
				assComments.push(item);
			});
		});
		// 종료싱크 없는 것들 처리
		for (let i in toAssEnds) {
			if (i >= smis.length) {
				toAssEnds[i].forEach((item) => {
					if (item.end) return;
					item.end = 35999999;
				});
			}
		}
		
		// 주석 기반 스크립트
		assComments.forEach((item) => {
			// TODO: 원래 {} 안의 문법 요소가 맞는지도 검증해야 되는데, 편의상 일단 넘김
			// 장기적으로는 아예 ASS 문법 파서를 만드는 게 맞을 듯?
			
			{	// 자체 fadein/out 태그 처리
				const fadeLength = item.end - item.start;
				item.text = item.text.replaceAll("\\fadein" , `\\fad(${fadeLength},0)`)
				                     .replaceAll("\\fadeout", `\\fad(0,${fadeLength})`);
			}
			{	// span fad 처리
				const fadBegin = item.text.indexOf("\\fad(");
				if (fadBegin > 0) {
					const fadEnd = item.text.indexOf(")", fadBegin);
					if (fadEnd > 0) {
						const fadLengths = item.text.substring(fadBegin + 5, fadEnd).split(",");
						if (fadLengths.length == 2) {
							let converted = false;
							if (fadLengths[0].startsWith("[") && fadLengths[0].endsWith("]")) {
								const f = fadLengths[0].substring(1, fadLengths[0].length - 1);
								if (isFinite(f)) {
									const span = Number(f);
									if ((span <= item.span) && (item.index + span < smis.length)) {
										fadLengths[0] = smis[item.index + span].start - smis[item.index].start;
										converted = true;
									}
								}
							}
							if (fadLengths[1].startsWith("[") && fadLengths[1].endsWith("]")) {
								const f = fadLengths[1].substring(1, fadLengths[1].length - 1);
								if (isFinite(f)) {
									const span = Number(f);
									if ((span <= item.span) && (item.index + item.span < smis.length)) {
										fadLengths[1] = smis[item.index + item.span].start - smis[item.index + item.span - span].start;
										converted = true;
									}
								}
							}
							if (converted) {
								item.text = item.text.substring(0, fadBegin + 5) + fadLengths.join(",") + item.text.substring(fadEnd);
							}
						}
					}
				}
			}
			{	// span t 처리
				let c = 0;
				let tBegin = 0;
				while ((tBegin = item.text.indexOf("\\t(", c, tBegin)) > 0) {
					const tEnd = item.text.indexOf(")", tBegin);
					if (tEnd > 0) {
						const tValues = item.text.substring(tBegin + 3, tEnd).split(",");
						if (tValues.length >= 3) {
							let converted = false;
							for (let i = 0; i < 2; i++) {
								if (tValues[i].startsWith("[") && tValues[i].endsWith("]")) {
									const f = tValues[i].substring(1, tValues[i].length - 1);
									if (isFinite(f)) {
										const span = Number(f);
										if ((span <= item.span) && (item.index + span < smis.length)) {
											tValues[i] = smis[item.index + span].start - smis[item.index].start;
											converted = true;
										}
									}
								}
							}
							if (converted) {
								item.text = item.text.substring(0, tBegin + 3) + tValues.join(",") + item.text.substring(tEnd);
							}
						}
						c = tEnd;
						continue;
					}
				}
			}
			{	// pos
				let c = 0;
				do {
					const tBegin = item.text.indexOf("\\pos(", c);
					if (tBegin > 0) {
						let bracket = 1;
						let tEnd = -1;
						for (let i = tBegin + 5; i < item.text.length; i++) {
							if (item.text[i] == ",") {
								if (bracket > 1) {
									// 수식 괄호 밖에서만 쉼표 쓸 수 있음
									break;
								}
							} else if (item.text[i] == "(") {
								bracket++;
							} else if (item.text[i] == ")") {
								bracket--;
								if (bracket == 0) {
									tEnd = i;
									break;
								}
							}
						}
						if (tEnd > 0) {
							// 수식 처리
							const tValues = item.text.substring(tBegin + 5, tEnd).split(",");
							let converted = false;
							for (let i = 0; i < tValues.length; i++) {
								try {
									let v = evalNumber(tValues[i]);
									if (isFinite(v)) {
										tValues[i] = v;
										converted = true;
									}
								} catch (e) {}
							}
							if (converted) {
								item.text = item.text.substring(0, tBegin + 5) + tValues.join(",") + item.text.substring(tEnd);
							}
							continue;
						}
					}
				} while (false);
			}
			{	// dpos
				let c = 0;
				do {
					const tBegin = item.text.indexOf("\\dpos(", c);
					if (tBegin > 0) {
						let bracket = 1;
						let tEnd = -1;
						for (let i = tBegin + 6; i < item.text.length; i++) {
							if (item.text[i] == ",") {
								if (bracket > 1) {
									// 수식 괄호 밖에서만 쉼표 쓸 수 있음
									break;
								}
							} else if (item.text[i] == "(") {
								bracket++;
							} else if (item.text[i] == ")") {
								bracket--;
								if (bracket == 0) {
									tEnd = i;
									break;
								}
							}
						}
						if (tEnd > 0) {
							// 수식 처리
							const tValues = item.text.substring(tBegin + 6, tEnd).split(",");
							let converted = false;
							for (let i = 0; i < tValues.length; i++) {
								try {
									let v = evalNumber(tValues[i]);
									if (isFinite(v)) {
										tValues[i] = v;
										converted = true;
									}
								} catch (e) {}
							}
							if (converted) {
								item.text = item.text.substring(0, tBegin + 6) + tValues.join(",") + item.text.substring(tEnd);
							}
							continue;
						}
					}
				} while (false);
			}
			{	// move
				let c = 0;
				do {
					const tBegin = item.text.indexOf("\\move(", c);
					if (tBegin > 0) {
						let bracket = 1;
						let tEnd = -1;
						for (let i = tBegin + 6; i < item.text.length; i++) {
							if (item.text[i] == ",") {
								if (bracket > 1) {
									// 수식 괄호 밖에서만 쉼표 쓸 수 있음
									break;
								}
							} else if (item.text[i] == "(") {
								bracket++;
							} else if (item.text[i] == ")") {
								bracket--;
								if (bracket == 0) {
									tEnd = i;
									break;
								}
							}
						}
						if (tEnd > 0) {
							// span 처리
							let tValues = item.text.substring(tBegin + 6, tEnd).split(",");
							if (tValues.length >= 6) {
								let converted = false;
								for (let i = 4; i < 6; i++) {
									if (tValues[i].startsWith("[") && tValues[i].endsWith("]")) {
										const f = tValues[i].substring(1, tValues[i].length - 1);
										if (isFinite(f)) {
											const span = Number(f);
											if ((span <= item.span) && (item.index + span < smis.length)) {
												tValues[i] = smis[item.index + span].start - smis[item.index].start;
												converted = true;
											}
										}
									}
								}
								if (converted) {
									item.text = item.text.substring(0, tBegin + 6) + tValues.join(",") + item.text.substring(tEnd);
									tValues = item.text.substring(tBegin + 6, tEnd).split(",");
								}
							}
							// 수식 처리
							if (tValues.length >= 4) {
								let converted = false;
								for (let i = 0; i < 4; i++) {
									try {
										let v = evalNumber(tValues[i]);
										if (isFinite(v)) {
											tValues[i] = v;
											converted = true;
										}
									} catch (e) {}
								}
								if (converted) {
									item.text = item.text.substring(0, tBegin + 6) + tValues.join(",") + item.text.substring(tEnd);
								}
							}
							c = tEnd;
							continue;
						}
					}
				} while (false);
			}
			{	// dmove
				let c = 0;
				do {
					const tBegin = item.text.indexOf("\\dmove(", c);
					if (tBegin > 0) {
						let bracket = 1;
						let tEnd = -1;
						for (let i = tBegin + 7; i < item.text.length; i++) {
							if (item.text[i] == ",") {
								if (bracket > 1) {
									// 수식 괄호 밖에서만 쉼표 쓸 수 있음
									break;
								}
							} else if (item.text[i] == "(") {
								bracket++;
							} else if (item.text[i] == ")") {
								bracket--;
								if (bracket == 0) {
									tEnd = i;
									break;
								}
							}
						}
						if (tEnd > 0) {
							// span 처리
							let tValues = item.text.substring(tBegin + 7, tEnd).split(",");
							if (tValues.length >= 6) {
								let converted = false;
								for (let i = 4; i < 6; i++) {
									if (tValues[i].startsWith("[") && tValues[i].endsWith("]")) {
										const f = tValues[i].substring(1, tValues[i].length - 1);
										if (isFinite(f)) {
											const span = Number(f);
											if ((span <= item.span) && (item.index + span < smis.length)) {
												tValues[i] = smis[item.index + span].start - smis[item.index].start;
												converted = true;
											}
										}
									}
								}
								if (converted) {
									item.text = item.text.substring(0, tBegin + 7) + tValues.join(",") + item.text.substring(tEnd);
									tValues = item.text.substring(tBegin + 7, tEnd).split(",");
								}
							}
							// 수식 처리
							if (tValues.length >= 4) {
								let converted = false;
								for (let i = 0; i < 4; i++) {
									try {
										let v = evalNumber(tValues[i]);
										if (isFinite(v)) {
											tValues[i] = v;
											converted = true;
										}
									} catch (e) {}
								}
								if (converted) {
									item.text = item.text.substring(0, tBegin + 7) + tValues.join(",") + item.text.substring(tEnd);
								}
							}
							c = tEnd;
							continue;
						}
					}
				} while (false);
			}
			{	// shift
				let c = 0;
				do {
					const tBegin = item.text.indexOf("\\shift(", c);
					if (tBegin > 0) {
						const tEnd = item.text.indexOf(")", tBegin);
						if (tEnd > 0) {
							// span 처리
							const tValues = item.text.substring(tBegin + 7, tEnd).split(",");
							if (tValues.length >= 4) {
								let converted = false;
								for (let i = 2; i < 4; i++) {
									if (tValues[i].startsWith("[") && tValues[i].endsWith("]")) {
										const f = tValues[i].substring(1, tValues[i].length - 1);
										if (isFinite(f)) {
											const span = Number(f);
											if ((span <= item.span) && (item.index + span < smis.length)) {
												tValues[i] = smis[item.index + span].start - smis[item.index].start;
												converted = true;
											}
										}
									}
								}
								if (converted) {
									item.text = item.text.substring(0, tBegin + 7) + tValues.join(",") + item.text.substring(tEnd);
								}
							}
							c = tEnd;
							continue;
						}
					}
				} while (false);
			}
			{	// zoom
				let c = 0;
				do {
					const tBegin = item.text.indexOf("\\zoom(", c);
					if (tBegin > 0) {
						const tEnd = item.text.indexOf(")", tBegin);
						if (tEnd > 0) {
							// span 처리
							const tValues = item.text.substring(tBegin + 6, tEnd).split(",");
							if (tValues.length >= 5) {
								let converted = false;
								for (let i = 3; i < 5; i++) {
									if (tValues[i].startsWith("[") && tValues[i].endsWith("]")) {
										const f = tValues[i].substring(1, tValues[i].length - 1);
										if (isFinite(f)) {
											const span = Number(f);
											if ((span <= item.span) && (item.index + span < smis.length)) {
												tValues[i] = smis[item.index + span].start - smis[item.index].start;
												converted = true;
											}
										}
									}
								}
								if (converted) {
									item.text = item.text.substring(0, tBegin + 6) + tValues.join(",") + item.text.substring(tEnd);
								}
							}
							continue;
						}
					}
				} while (false);
			}
			
			const event = new AssEvent(item.start, item.end, item.style, item.text, item.layer);
			event.owner = item.smi;
			event.comment = item.ass;
			assEvents.body.push(event);
			
			// [SMI]는 후처리 결과를 반영해야 함
			if (event.comment.indexOf("[SMI]") >= 0) {
				if (!event.owner.preAss) {
					event.owner.preAss = [];
				}
				event.owner.preAss.push(event);
			}
		});
		
		if ((style.output & 0b10) == 0) {
			// ASS 변환 대상 제외
			syncs.push(hold.syncs = []);
			hold.smiFile = null;
		} else {
			// SMI 기반 스크립트
			syncs.push(hold.syncs = hold.smiFile.toSyncs());
		}
	});
	{	// 홀드 결합 pos 자동 조정
		const an2Holds = [];
		holds.forEach((hold) => {
			let style = hold.style;
			if (style.follow == "main") {
				style = (holds[0].follow == "setting") ? Subtitle.DefaultStyle : holds[0].style;
			} else if (style.follow == "setting") {
				style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
			}
			if (style.Alignment != 2 && style.Alignment != 5) {
				// ASS에서 정중앙 혹은 중앙 하단이 아니면 제외
				return;
			}
			an2Holds.push(hold);
		});
		// 아래인 것부터 정렬
		an2Holds.sort((a, b) => {
			return a.pos - b.pos;
		});
		
		if (an2Holds.length > 1) {
			const usedLines = []; // 각 싱크에 사용된 줄 수
			an2Holds.forEach((hold) => {
				let style = hold.style;
				if (style.follow == "main") {
					style = (holds[0].follow == "setting") ? Subtitle.DefaultStyle : holds[0].style;
				} else if (style.follow == "setting") {
					style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
				}
				hold.syncs.forEach((sync) => {
					let useBottom = true; // an2Holds에 애초에 걸러진 것만 있음
					let isEmpty = true; // 주석만 있는 싱크도 남아 있을 수 있음
					for (let j = 0; j < sync.text.length; j++) {
						const t = sync.text[j];
						const ass = t.ass;
						if (isEmpty) isEmpty = (!ass && (!t.text || !t.text.replaceAll("&nbsp;", " ").trim()));
						if (ass && (ass.indexOf("\\an") > 0)) {
							const an = ass[ass.indexOf("\\an") + 3];
							if (an % 3 != 2) {
								// 개별적으로 좌우 구석에 밀었을 경우 제외
								useBottom = false;
								break;
							}
						}
					}
					if (isEmpty) {
						// 내용물 없으면 건너뛰기
						return;
					}
					if (!useBottom) {
						// \pos를 지정했으면 좌우 구석이 아니므로 중앙 높이를 차지할 수 있음
						for (let j = 0; j < sync.text.length; j++) {
							const ass = sync.text[j].ass;
							if (ass && (ass.indexOf("\\pos") > 0)) {
								useBottom = true;
								break;
							}
						}
					}
					if (!useBottom) {
						return;
					}
					
					let bottom = 0;
					
					// 이미 확인된 줄과 비교
					let j = 0
					for (; j < usedLines.length; j++) {
						if (sync.start == usedLines[j].start) {
							bottom = usedLines[j].bottom;
							break;
						} else if (sync.start < usedLines[j].start) {
							bottom = (j > 0) ? usedLines[j - 1].bottom : 0;
							break;
						}
					}
					
					const nextLines = [];
					let k = j;
					for (; k < usedLines.length; k++) {
						if (sync.end == usedLines[k].start) {
							break;
						} else if (sync.end < usedLines[k].start) {
							nextLines.push({
									start: sync.end
								,	bottom: ((k > 0) ? usedLines[k - 1].bottom : 0)
							});
							break;
						}
						bottom = Math.max(bottom, usedLines[k].bottom);
					}
					if (k == usedLines.length) {
						// 뒤쪽이 없었으면 끝내기 잡아줌
						nextLines.push({
								start: sync.end
							,	bottom: 0
						});
					}
					
					sync.bottom = bottom;
					if (!sync.origin.skip) { // SMI 무시한 경우엔 더하지 않음
						const lines = sync.getLineCount();
						if (bottom == 0) {
							bottom = style.MarginV;
						}
						bottom += lines * style.Fontsize;
					}
					
					nextLines.push(...usedLines.slice(k));
					usedLines.length = j;
					if (j > 0
					 && usedLines[j - 1].bottom == bottom) {
						// 앞쪽이랑 같으면 건너뜀
					} else {
						usedLines.push({
								start: sync.start
							,	bottom: bottom
						});
					}
					usedLines.push(...nextLines);
				});
			});
		}
	}
	for (let h = 1; h < holds.length; h++) {
		// SMI에서 용도가 다른 <b> 태그 속성 없애고 진행
		syncs[h].forEach((sync) => {
			sync.text.forEach((attr) => {
				if (attr.b) attr.b = false;
			});
		});
		// 홀드 내용물 추가
		assFile.addFromSyncs(syncs[h], (holds[h].style.follow == "main") ? "Default" : holds[h].name);
	}
	// 메인 홀드를 마지막에 추가
	assFile.addFromSyncs(syncs[0], "Default");
	
	// 홀드에 없는 스타일 추가
	assStyles.body.push(...appendStyles);
	
	let eventsBody = assFile.getEvents().body;
	{	// ASS 자막은 SMI와 싱크 타이밍이 미묘하게 달라서 보정 필요
		if (Subtitle.video.fs.length) {
			for (let i = appendEvents.length; i < eventsBody.length; i++) {
				const item = eventsBody[i];
				item.Start = AssEvent.toAssTime((item.start = Subtitle.findSync(item.start)) - 15);
				if (item.end <= Subtitle.video.fs[Subtitle.video.fs.length - 1]) {
					item.End = AssEvent.toAssTime((item.end = Subtitle.findSync(item.end)) - 15);
				} else {
					item.End = AssEvent.toAssTime(item.end, false);
				}
//				if (item.start == 0) item.start = 1;
			}
		} else {
			// 프레임 값 없으면 fps 기반으로 계산
			const FL = Subtitle.video.FL;
			for (let i = appendEvents.length; i < eventsBody.length; i++) {
				const item = eventsBody[i];
				item.Start = Math.max(1, ((Math.round(item.start / FL) - 0.5) * FL) - 15);
				item.End   = Math.max(1, ((Math.round(item.end   / FL) - 0.5) * FL) - 15);
			}
		}
		
		const defaultPoss = {};
		function getDefaultPos(styleName, an=0) {
			let defPos = defaultPoss[styleName];
			if (an) {
				defPos = AssFile.getDefaultPos(assFile.getStyle(styleName), playResX, playResY, an);
			} else {
				if (!defPos) {
					defaultPoss[styleName] = defPos = AssFile.getDefaultPos(assFile.getStyle(styleName), playResX, playResY);
				}
			}
			return defPos;
		}
		
		let body = [];
		eventsBody.forEach((item) => {
			// 뒤쪽에 붙은 군더더기 종료태그 삭제
			item.clearEnds();
			
			{	// 자체 카메라 원점 조절 태그 처리
				let isTag = false;
				let last = { isTag: false, text: "" };
				const tokens = [last];
				const tagTokens = [];
				for (let i = 0; i < item.Text.length; i++) {
					const c = item.Text[i];
					if (isTag) {
						if (c == '}') {
							tokens.push(last = { isTag: (isTag = false), text: "" });
						} else {
							last.text += c
						}
					} else {
						if (c == '{') {
							tokens.push(last = { isTag: (isTag = true), text: "" });
							tagTokens.push(last);
						} else {
							last.text += c
						}
					}
				}
				// org는 없으면서 frx or fry, pos, cam 태그가 있을 때만 동작
				let ts = []; // t 태그 모두 기억
				let as = []; // 투명도 태그 모두 기억
				let an = 0;
				let fad = null;
				let frx = 0;
				let fry = 0;
				let frz = 0;
				let org = null;
				let pos = null;
				let dpos = null;
				let zoom = null;
				let shift = null;
				let shake = null;
				let shifts = null;
				let clip = null;
				let sgrd = null;
				
				for (let i = 0; i < tagTokens.length; i++) {
					const tokenText = tagTokens[i].text;
					const tags = tagTokens[i].tags = [];
					{
						let tag = "";
						let bracket = 0;
						for (let j = 0; j < tokenText.length; j++) {
							const c = tokenText[j];
							if (bracket == 0) {
								switch (c) {
									case "\\": tags.push(tag); tag = ""; break;
									case "(": tag += c; bracket++; break;
									default: tag += c;
								}
							} else {
								switch (c) {
									case "(": tag += c; bracket++; break;
									case ")": tag += c; bracket--; break;
									default: tag += c;
								}
							}
						}
						tags.push(tag);
					}
					for (let j = 0; j < tags.length; j++) {
						const tag = tags[j];
						if (tag.startsWith("t(") && tag.endsWith(")")) {
							const values = tag.substring(2, tag.length - 1).split(",");
							if (values.length >= 3 && isFinite(values[0]) && isFinite(values[1])) {
								ts.push({ i: i, j: j
									,	start: Number(values[0])
									,	end  : Number(values[1])
									,	tags: tag.substring(2, tag.length - 1).split("\\").slice(1)
								});
							} else {
								ts.push({ i: i, j: j
									,	start: 0, end: item.end - item.start
									,	tags: tag.substring(2, tag.length - 1).split("\\").slice(1)
								});
							}
						} else if (tag.startsWith("alpha")) {
							if (tag.length == 10 && tag.startsWith("alpha&H") && tag.endsWith("&")) {
								const value = "0x"+tag.substring(7, 9);
								if (isFinite(value)) {
									as.push({ i: i, j: j, tag: "alpha", value: Number(value) });
								}
							}
						} else if (tag.startsWith("1a")) {
							if (tag.length == 7 && tag.startsWith("1a&H") && tag.endsWith("&")) {
								const value = "0x"+tag.substring(4, 6);
								if (isFinite(value)) {
									as.push({ i: i, j: j, tag: "1a", value: Number(value) });
								}
							}
						} else if (tag.startsWith("3a")) {
							if (tag.length == 7 && tag.startsWith("3a&H") && tag.endsWith("&")) {
								const value = "0x"+tag.substring(4, 6);
								if (isFinite(value)) {
									as.push({ i: i, j: j, tag: "3a", value: Number(value) });
								}
							}
						} else if (tag.startsWith("4a")) {
							if (tag.length == 7 && tag.startsWith("4a&H") && tag.endsWith("&")) {
								const value = "0x"+tag.substring(4, 6);
								if (isFinite(value)) {
									as.push({ i: i, j: j, tag: "4a", value: Number(value) });
								}
							}
						} else if (!an && tag.startsWith("an") && tag.length == 3 && isFinite(tag[2])) {
							// pos 태그 없이 기본 좌표 구해야 하는 경우에 활용
							an = Number(tag[2]);
							
						} else if (!fad && tag.startsWith("fad(") && tag.endsWith(")")) {
							const values = tag.substring(4, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								fad = { i: i, j: j
									,	in : Number(values[0])
									,	out: Number(values[1])
								};
							}
						} else if (!frx && tag.startsWith("frx")) {
							const value = tag.substring(3);
							if (isFinite(value)) {
								frx = Number(value);
							}
						} else if (!fry && tag.startsWith("fry")) {
							const value = tag.substring(3);
							if (isFinite(value)) {
								fry = Number(value);
							}
						} else if (!frz && tag.startsWith("frz")) {
							const value = tag.substring(3);
							if (isFinite(value)) {
								frz = Number(value);
							}
						} else if (!frz && tag.startsWith("fr")) {
							const value = tag.substring(2);
							if (isFinite(value)) {
								frz = Number(value);
							}
						} else if (!org && tag.startsWith("org(") && tag.endsWith(")")) {
							const values = tag.substring(4, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								org = { i: i, j: j, values: values
									,	x: values[0] = Number(values[0])
									,	y: values[1] = Number(values[1])
								};
							}
						} else if (!pos && tag.startsWith("pos(") && tag.endsWith(")")) {
							const values = tag.substring(4, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								pos = { i: i, j: j, values: values, tag: "pos"
									,	x: values[0] = Number(values[0])
									,	y: values[1] = Number(values[1])
								};
							}
						} else if (!pos && tag.startsWith("move(") && tag.endsWith(")")) {
							const values = tag.substring(5, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								pos = { i: i, j: j, values: values, tag: "move"
									,	x: values[0] = Number(values[0])
									,	y: values[1] = Number(values[1])
								};
							}
						} else if (!dpos && tag.startsWith("dpos(") && tag.endsWith(")")) {
							const values = tag.substring(5, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								dpos = { i: i, j: j, values: values, tag: "pos"
									,	x: values[0] = Number(values[0])
									,	y: values[1] = Number(values[1])
								};
							}
						} else if (!dpos && tag.startsWith("dmove(") && tag.endsWith(")")) {
							const values = tag.substring(6, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								dpos = { i: i, j: j, values: values, tag: "pos" // 인자 4개 이상인 것 확인 전엔 일단 pos로 둠
									,	x: values[0] = Number(values[0])
									,	y: values[1] = Number(values[1])
								};
								if (values.length >= 4 && isFinite(values[2]) && isFinite(values[3])) {
									dpos.tag = "move"; // 인자 4개 이상인 것 확인되면 move로 처리
									dpos.x2 = values[2] = Number(values[2]);
									dpos.y2 = values[3] = Number(values[3]);
								}
							}
						} else if (!zoom && tag.startsWith("zoom(") && tag.endsWith(")")) {
							const values = tag.substring(5, tag.length - 1).split(",");
							if (isFinite(values[0])) {
								// 기본 문법은 \zoom(ratio)
								zoom = { i: i, j: j
									,	x: playResX / 2
									,	y: playResY / 2
									,	ratio: Number(values[0])
								};
								if (values.length >= 3 && isFinite(values[1]) && isFinite(values[2])) {
									// 원점 지정 \zoom(x,y,ratio)
									zoom.x = zoom.ratio;
									zoom.y = Number(values[1]);
									zoom.ratio = Number(values[2]);
									if (isFinite(values[3]) && isFinite(values[4])) {
										zoom.t1 = Number(values[3]);
										zoom.t2 = Number(values[4]);
									}
								}
								tagTokens[i].tags[j] = "";
							}
						} else if (!shift && tag.startsWith("shift(") && tag.endsWith(")")) {
							const values = tag.substring(6, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								// \\shift(dx,dy)
								shift = { i: i, j: j, dx: Number(values[0]), dy: Number(values[1]) };
								if (isFinite(values[2]) && isFinite(values[3])) {
									shift.t1 = Number(values[2]);
									shift.t2 = Number(values[3]);
								};
								tagTokens[i].tags[j] = "";
							}
						} else if (!shake && tag.startsWith("shake(") && tag.endsWith(")")) {
							const values = tag.substring(6, tag.length - 1).split(",");
							if (values.length >= 2 && isFinite(values[0]) && isFinite(values[1])) {
								// TODO: 흔들기 방식을 바꿀 수 있도록 이쪽으로 가져옴
								const size = Number(values[0]);
								const step = Number(values[1]);
								/* 현재 흔들기 방식: 8방향 고정 이동
								 * ５０３
								 * ２※６
								 * ７４１
								 */
								let x = 0, y = 0;
								// 좌우로 흔들기
								switch (step % 8) {
									case 2: case 5: case 7: x = -size; break; // 왼쪽으로
									case 1: case 3: case 6: x =  size; break; // 오른쪽으로
								}
								// 상하로 흔들기
								switch (step % 8) {
									case 0: case 3: case 5: y = -size; break; // 위로
									case 1: case 4: case 7: y =  size; break; // 아래로
								}
								// TODO: 랜덤성 있어 보이는 흔들기 효과로 개선할 것
								shake = { i: i, j: j, x: x, y: y };
								tagTokens[i].tags[j] = "";
							}
						} else if (!shifts && tag.startsWith("shifts(") && tag.endsWith(")")) {
							// 원래 쉼표, x로 개발 시작했는데, 실사용 경험상 공백, 콜론으로 정책 변경
							// 예외적이긴 하지만, 쉼표만으로 구분된 \shifts 태그를 손으로 수정하려고 하면 순서쌍을 알아보기 힘듦
							const textValues = tag.substring(7, tag.length - 1).replaceAll("x", ":").replaceAll(" ", ",");
							const values = textValues.split(",");
							if (values.length >= 2) {
								// \\shifts(dx1,dy1,dx2,dy2,...)
								shifts = { i: i, j: j, list: [{x:0,y:0}]
									,	forced: (textValues.indexOf(".") > 0) // 소수점 있으면 아래에서 보정 돌리지 않음
								};
								for (let i = 0; i+1 < values.length; i+=2) {
									const shift = {
											x: isFinite(values[i  ]) ? Number(values[i  ]) : 0
										,	y: isFinite(values[i+1]) ? Number(values[i+1]) : 0
									};
									let length = 1;
									if (values[i+1].indexOf(":") > 0) {
										const v = values[i+1].split(":");
										if (v.length == 2 && isFinite(v[0]) && isFinite(v[1])) {
											shift.y = Number(v[0]);
											length = Number(v[1]);
										}
									}
									for (let j = 0; j < length; j++) {
										shifts.list.push(shift);
									}
								}
								tagTokens[i].tags[j] = "";
							}
						} else if (!sgrd && tag.startsWith("sgrd(") && tag.endsWith(")")) {
							// 재구성 실패 시에도 \sgrd -> \grd 변환
							tagTokens[i].tags[j] = tag.substring(1);
							
							let values = tag.substring(5, tag.length - 1).split(",");
							if (values.length >= 4) {
								values[0] = values[0].split("\\pos(");
								if (values[0].length == 2 && isFinite(values[0][1])) {
									values[1] = values[1].split(")");
									if (values[1].length == 2 && isFinite(values[1][0])) {
										values[2] = values[2].split("\\pos(");
										if (values[2].length == 2 && isFinite(values[2][1])) {
											values[3] = values[3].split(")");
											if (values[3].length == 2 && isFinite(values[3][0])) {
												sgrd = { i: i, j: j
													,	from: {
																prev: values[0][0]
															,	x: Number(values[0][1])
															,	y: Number(values[1][0])
															,	next: values[1][1]
														}
													,	to  : {
																prev: values[2][0]
															,	x: Number(values[2][1])
															,	y: Number(values[3][0])
															,	next: values[3][1]
														}
													,	values: ["", ""]
												};
												sgrd.values.push(...values.slice(4));
											}
										}
									}
								}
							}
						} else if (!clip) {
							// \sclip/\siclip인 경우 shifts를 함께 반영
							// 중복 체크를 위해 \clip/\iclip도 확인
							if (tag.startsWith("clip(") && tag.endsWith(")")) {
								clip = { i: i, j: j, tag: "clip" };
							} else if (tag.startsWith("iclip(") && tag.endsWith(")")) {
								clip = { i: i, j: j, tag: "iclip" };
							} else if (tag.startsWith("sclip(") && tag.endsWith(")")) {
								clip = { i: i, j: j, tag: "sclip", value: tag.substring(6, tag.length - 1) };
							} else if (tag.startsWith("siclip(") && tag.endsWith(")")) {
								clip = { i: i, j: j, tag: "siclip", value: tag.substring(7, tag.length - 1) };
							}
						}
					}
				}
				if (clip) {
					if (clip.tag == "clip"
					 || clip.tag == "iclip") {
						// \clip/\iclip에 대해선 추가 작업 필요 없음
						clip = null;
					} else {
						// 태그 앞 s 제거
						tagTokens[clip.i].tags[clip.j] = `${clip.tag = clip.tag.substring(1)}(${clip.value})`;
						if (shifts) {
							const values = clip.value.split(",");
							if (values.length == 4
							 && isFinite(values[0])
							 && isFinite(values[1])
							 && isFinite(values[2])
							 && isFinite(values[3])
							) {
								clip.values = [
									Number(values[0])
								,	Number(values[1])
								,	Number(values[2])
								,	Number(values[3])
								];
							} else {
								clip.values = clip.value.split(" ");
								for (let k = 0; k < clip.values.length; k++) {
									if (isFinite(clip.values[k])) {
										clip.values[k] = Number(clip.values[k]);
									}
								}
							}
						}
					}
				}
				
				let transformed = false;
				if (shift) {
					let move = null;
					if (pos) {
						if (pos.tag == "pos") {
							move = pos;
						}
					} else if (dpos) {
						if (dpos.tag == "dpos") {
							move = dpos;
						}
					} else {
						// 좌표 없었으면 스타일 기반으로 기본 위치 찾기
						const defPos = getDefaultPos(item.Style, an);
						move = { i: shift.i, j: shift.j // 좌표가 없었으므로 \shift 태그 자리를 대체
							,	values: [defPos.x, defPos.y]
							,	x: defPos.x, y: defPos.y
						};
					}
					{	// 일괄 이동 좌표 계산
						move.tag = "move";
						move.values[2] = move.x2 = move.x + shift.dx;
						move.values[3] = move.y2 = move.y + shift.dy;
						if (shift.t1 != undefined && shift.t2 != undefined) {
							move.values[4] = shift.t1;
							move.values[5] = shift.t2;
						}
						tagTokens[move.i].tags[move.j] = `${move.tag}(${move.values.join(",")})`;
					}
					transformed = true;
					
				} else if (zoom) {
					// shift가 없을 때만 동작
					let move = null;
					if (pos) {
						if (pos.tag == "pos") {
							move = pos;
						}
					} else if (dpos) {
						if (dpos.tag == "dpos") {
							move = dpos;
						}
					} else {
						// 좌표 없었으면 스타일 기반으로 기본 위치 찾기
						const defPos = getDefaultPos(item.Style, an);
						move = { i: zoom.i, j: zoom.j // 좌표가 없었으므로 \zoom 태그 자리를 대체
							,	values: [defPos.x, defPos.y]
							,	x: defPos.x, y: defPos.y
						};
					}
					{	// 기준점 기준으로 일괄 확대 좌표 계산
						move.tag = "move";
						move.x2 = (zoom.x + (move.x - zoom.x) * zoom.ratio / 100);
						move.y2 = (zoom.y + (move.y - zoom.y) * zoom.ratio / 100);
						if ((move.x == move.x2)
						 && (move.y == move.y2)) {
							// move가 무의미하면 다시 pos로 변경
							move.tag = "pos";
						} else {
							move.values[2] = move.x2 = move.x2.toFixed(2);
							move.values[3] = move.y2 = move.y2.toFixed(2);
							if (zoom.t1 != undefined && zoom.t2 != undefined) {
								move.values[4] = zoom.t1;
								move.values[5] = zoom.t2;
							}
						}
						tagTokens[move.i].tags[move.j] = `${move.tag}(${move.values.join(",")})`;
					}
					// 가장 앞쪽에 글씨 확대 넣어줌
					tokens[0].text = `{\\t(\\fscx${zoom.ratio}\\fscy${zoom.ratio})}` + tokens[0].text;
					transformed = true;
					
				} else if (shifts) {
					if (pos) {
						if (pos.tag == "pos") {
							// \move 태그 등은 같이 쓸 수 없음
							transformed = true;
						}
					} else if (dpos) {
						if (dpos.tag == "dpos") {
							// \dmove 태그 등은 같이 쓸 수 없음
							transformed = true;
						}
					} else {
						// 좌표 태그 없는 경우
						transformed = true;
					}
				}
				
				if (dpos && !pos) {
					if (org && (frx || fry || frz)) {
						let x = dpos.x;
						let y = dpos.y;
						if (shake) { // 흔들기 효과 추가 적용
							x += (shake.x * playResY / 300);
							y += (shake.y * playResY / 300);
						}
						const newPos = reverseRotate(org.x, org.y, frx, fry, frz, x, y);
						if (newPos) {
							dpos.values[0] = newPos.x.toFixed(2);
							dpos.values[1] = newPos.y.toFixed(2);
						}
					}
					if (dpos.tag == "move" && (frx || fry || frz)) {
						// move 2차 좌표 변형
						const morg = org ? org : dpos;
						const newPos = reverseRotate(morg.x, morg.y, frx, fry, frz, dpos.x2, dpos.y2);
						if (newPos) {
							dpos.values[2] = newPos.x.toFixed(2);
							dpos.values[3] = newPos.y.toFixed(2);
						}
					}
					
					tagTokens[dpos.i].tags[dpos.j] = `${dpos.tag}(${dpos.values.join(",")})`;
					transformed = true;
					
				} else if (shake) {
					 // 흔들기 효과 추가 적용
					if (!pos) {
						// pos 태그 없었으면 스타일 기반으로 기본 위치 찾기
						const defPos = getDefaultPos(item.Style, an);
						pos = { i: shake.i, j: shake.j, x: defPos.x, y: defPos.y };
					}
					if (pos) {
						const x = (pos.x + (shake.x * playResY / 300)).toFixed(2);
						const y = (pos.y + (shake.y * playResY / 300)).toFixed(2);
						tagTokens[pos.i].tags[pos.j] = `pos(${x},${y})`;
						transformed = true;
					}
				}
				
				if (transformed) {
					if (shifts) {
						const startIndex = Subtitle.findSyncIndex(item.start);
						const endIndex   = Subtitle.findSyncIndex(item.end  );
						const frameCount = endIndex - startIndex;
						
						// 움직임 부드럽게 보정
						// TODO: x, y 따로 계산할까...?
						if (!shifts.forced) {
							//*
							let moveGroupBegin = 0;
							let wasMove0 = false;
							let move0s = 0;
							let moved = false;
							let lastMove = { x: 0, y: 0 };
							let withReverse = false;
							let lastShift = shifts.list[0];
							for (let si = 1; si < frameCount; si++) {
								const shift = shifts.list[si < shifts.list.length ? si : shifts.list.length - 1];
								const moveX = shift.x - lastShift.x;
								const moveY = shift.y - lastShift.y;
								const move = Math.abs(moveX) + Math.abs(moveY);
								if (move > 3) { // 좌표 이동량이 3을 넘으면 그룹 끊기
									// 끊으면서 이전 그룹 처리
									if (moved && si - moveGroupBegin > 3) {
										let begin = moveGroupBegin;
										if (begin > 0) {
											const first  = shifts.list[begin];
											const second = shifts.list[begin + 1];
											if (first.x == second.x && first.y == second.y) {
												// 첫 항목이 단독 좌표가 아니면 보정치 계산 범위 확장
												begin--;
											}
										}
										let end = si;
										{
											const last   = shifts.list[end - 1];
											const second = shifts.list[end - 2];
											if (last.x == second.x && last.y == second.y) {
												// 마지막 항목이 단독 좌표가 아니면 보정치 계산 범위 확장
												end++;
											}
										}
										const prev = shifts.list.slice(0, begin);
										const list = gaussianSmoothPath(shifts.list.slice(begin, end), withReverse ? 1 : 6);
										const next = shifts.list.slice(end);
										shifts.list = prev.concat(list).concat(next);
									}
									moveGroupBegin = si;
									wasMove0 = false;
									move0s = 0;
									moved = false;
									withReverse = false;
								} else {
									if (move) {
										// 그룹 내에서 움직임이 있어야 실제로 처리
										wasMove0 = false;
										moved = true;
										if (!withReverse) {
											// 이동 방향 역전이 있으면 의도된 떨림으로 간주해 보정치 줄임
											if ((lastMove.x * moveX < 0)
											 || (lastMove.y * moveY < 0)) {
												withReverse = true;
											}
										}
									} else if (!wasMove0) {
										// 2프레임 이상 정지가 2회 이상 있을 때 처리
										wasMove0 = true;
										move0s++;
									}
									lastMove = { x: moveX, y: moveY };
								}
								lastShift = shift;
							}
							// 마지막 잔여 그룹 처리
							if (moved && frameCount - moveGroupBegin > 3) {
								let begin = moveGroupBegin;
								if (begin > 0) {
									const first  = shifts.list[begin];
									const second = shifts.list[begin + 1];
									if (first.x == second.x && first.y == second.y) {
										// 첫 항목이 단독 좌표가 아니면 보정치 계산 범위 확장
										begin--;
									}
								}
								const prev = shifts.list.slice(0, begin);
								const list = gaussianSmoothPath(shifts.list.slice(begin), withReverse ? 1 : 6);
								shifts.list = prev.concat(list);
							}
							/*/
							["x","y"].forEach((a) => {
								let moveGroupBegin = 0;
								let wasMove0 = false;
								let move0s = 0;
								let moved = false;
								let lastMove = 0;
								let withReverse = false;
								let lastShift = shifts.list[0];
								for (let si = 1; si < frameCount; si++) {
									const shift = shifts.list[si < shifts.list.length ? si : shifts.list.length - 1];
									const move = {
											x: shift.x - lastShift.x
										,	y: shift.y - lastShift.y
									}
									if (Math.abs(move.x) + Math.abs(move.y) > 3) { // 좌표 이동량이 3을 넘으면 그룹 끊기
										// 끊으면서 이전 그룹 처리
										if (moved && si - moveGroupBegin > 3) {
											let begin = moveGroupBegin;
											if (begin > 0) {
												const first  = shifts.list[begin];
												const second = shifts.list[begin + 1];
												if (first[a] == second[a]) {
													// 첫 항목이 단독 좌표가 아니면 보정치 계산 범위 확장
													begin--;
												}
											}
											let end = si;
											{
												const last   = shifts.list[end - 1];
												const second = shifts.list[end - 2];
												if (last[a] == second[a]) {
													// 마지막 항목이 단독 좌표가 아니면 보정치 계산 범위 확장
													end++;
												}
											}
											const prev = shifts.list.slice(0, begin);
											const list = gaussianSmooth(shifts.list.slice(begin, end), a, withReverse ? 1 : 6);
											const next = shifts.list.slice(end);
											shifts.list = prev.concat(list).concat(next);
										}
										moveGroupBegin = si;
										wasMove0 = false;
										move0s = 0;
										moved = false;
										withReverse = false;
									} else {
										if (move[a]) {
											// 그룹 내에서 움직임이 있어야 실제로 처리
											wasMove0 = false;
											moved = true;
											if (!withReverse) {
												// 이동 방향 역전이 있으면 의도된 떨림으로 간주해 보정치 줄임
												if (lastMove[a] * move[a] < 0) {
													withReverse = true;
												}
											}
										} else if (!wasMove0) {
											// 2프레임 이상 정지가 2회 이상 있을 때 처리
											wasMove0 = true;
											move0s++;
										}
										lastMove = move[a];
									}
									lastShift = shift;
								}
								// 마지막 잔여 그룹 처리
								if (moved && frameCount - moveGroupBegin > 3) {
									let begin = moveGroupBegin;
									if (begin > 0) {
										const first  = shifts.list[begin];
										const second = shifts.list[begin + 1];
										if (first[a] == second[a]) {
											// 첫 항목이 단독 좌표가 아니면 보정치 계산 범위 확장
											begin--;
										}
									}
									const prev = shifts.list.slice(0, begin);
									const list = gaussianSmooth(shifts.list.slice(begin), a, withReverse ? 1 : 6);
									shifts.list = prev.concat(list);
								}
							});
							//*/
						}
						
						let p = pos ?? dpos;
						if (!p) {
							// pos 태그 없었으면 스타일 기반으로 기본 위치 찾기
							const defPos = getDefaultPos(item.Style, an);
							p = { i: shifts.i, j: shifts.j, x: defPos.x, y: defPos.y };
						}
						let shiftsBody = [];
						let last = {};
						let lastShift = {x:1,y:1}; // 첫 번째 값 (0,0)과 다른 값으로 초기화
						
						const hasTransition = (ts.length > 0 || fad != null);
						
						for (let si = 0; si < frameCount; si++) {
							if (shifts.list.length <= si) {
								last.end = item.end;
								last.End = item.End;
								break;
							}
							const shift = shifts.list[si];
							const fi = startIndex + si;
							if (shift.x == lastShift.x && shift.y == lastShift.y) {
								// 기존 좌표 유지
								last.End = AssEvent.toAssTime(last.end = Subtitle.video.fs[fi+1], true);
								last.frames++;

							} else {
								// 신규 좌표
								tagTokens[p.i].tags[p.j] = `pos(${Number((p.x + shift.x).toFixed(1))},${Number((p.y + shift.y).toFixed(1))})`;
								
								if (clip) {
									const values = [];
									let isX = true;
									clip.values.forEach((v) => {
										if (isFinite(v)) {
											if (isX) {
												values.push(v + shift.x);
											} else {
												values.push(v + shift.y);
											}
											isX = !isX;
										} else {
											values.push(v);
										}
									});
									if (values.length == 4) {
										// 사각형
										tagTokens[clip.i].tags[clip.j] = `${clip.tag}(${values.join(",")})`;
									} else {
										// 다각형
										tagTokens[clip.i].tags[clip.j] = `${clip.tag}(${values.join(" ")})`;
									}
								}
								
								if (sgrd) {
									// 그라데이션 좌표 이동
									sgrd.values[0] = `${sgrd.from.prev}\\pos(${sgrd.from.x + shift.x},${sgrd.from.y + shift.y})\\${sgrd.from.next}`;
									sgrd.values[1] = `${sgrd.to  .prev}\\pos(${sgrd.to  .x + shift.x},${sgrd.to  .y + shift.y})\\${sgrd.to  .next}`;
									tagTokens[sgrd.i].tags[sgrd.j] = `grd(${sgrd.values.join(",")})`;
								}
								
								let text = "";
								if (!hasTransition) {
									tokens.forEach((token, i) => {
										if (i % 2 == 0) {
											text += token.text;
										} else {
											text += "{" + token.tags.join("\\").replaceAll("\\\\", "\\") + "}";
										}
									});
									text = text.replaceAll("}{", "");
								}
								body.push(last = new AssEvent(Subtitle.video.fs[fi], Subtitle.video.fs[fi+1], item.Style, text, item.Layer));
								shiftsBody.push(last);
								last.frames = 1;
								if (hasTransition) {
									// ts/fad 시분할 시 텍스트 재생성 필요
									last.tokens = JSON.parse(JSON.stringify(tokens));
								}
							}
							lastShift = shift;
						}
						if (hasTransition) {
							// \t 태그 내용물 파싱
							ts.forEach((t) => {
								const values = t.values = [];
								t.tags.forEach((tag) => {
									if (tag.startsWith("c&H") && tag.endsWith("&") && tag.length == 10) {
										const value = tag.substring(3,9);
										if (isFinite("0x" + value)) {
											values.push({ tag: "c" , value: [
												Number("0x"+value.substring(0,2))
											,	Number("0x"+value.substring(2,4))
											,	Number("0x"+value.substring(4,6))
											] });
										}
									} else if (tag.startsWith("3c&H") && tag.endsWith("&") && tag.length == 11) {
										const value = tag.substring(4,10);
										if (isFinite("0x" + value)) {
											values.push({ tag: "3c" , value: [
												Number("0x"+value.substring(0,2))
											,	Number("0x"+value.substring(2,4))
											,	Number("0x"+value.substring(4,6))
											] });
										}
									} else if (tag.startsWith("4c&H") && tag.endsWith("&") && tag.length == 11) {
										const value = tag.substring(4,10);
										if (isFinite("0x" + value)) {
											values.push({ tag: "4c" , value: [
												Number("0x"+value.substring(0,2))
											,	Number("0x"+value.substring(2,4))
											,	Number("0x"+value.substring(4,6))
											] });
										}
									} else if (tag.startsWith("1a&H") && tag.endsWith("&") && tag.length == 7) {
										const value = "0x"+tag.substring(4,6);
										if (isFinite(value)) {
											values.push({ tag: "1a" , value: [ Number(value) ] });
										}
									} else if (tag.startsWith("3a&H") && tag.endsWith("&") && tag.length == 7) {
										const value = "0x"+tag.substring(4,6);
										if (isFinite(value)) {
											values.push({ tag: "3a" , value: [ Number(value) ] });
										}
									} else if (tag.startsWith("4a&H") && tag.endsWith("&") && tag.length == 7) {
										const value = "0x"+tag.substring(4,6);
										if (isFinite(value)) {
											values.push({ tag: "4a" , value: [ Number(value) ] });
										}
									} else if (tag.startsWith("alpha&H") && tag.endsWith("&") && tag.length == 10) {
										const value = "0x"+tag.substring(7,9);
										if (isFinite(value)) {
											values.push({ tag: "alpha" , value: [ Number(value) ] });
										}
									} else if (tag.startsWith("fscx")) {
										const value = tag.substring(4);
										if (isFinite(value)) {
											values.push({ tag: "fscx", value: Number(value) });
										}
									} else if (tag.startsWith("fscy")) {
										const value = tag.substring(4);
										if (isFinite(value)) {
											values.push({ tag: "fscy", value: Number(value) });
										}
									} else if (tag.startsWith("fsp")) {
										const value = tag.substring(3);
										if (isFinite(value)) {
											values.push({ tag: "fsp", value: Number(value) });
										}
									} else if (tag.startsWith("fs")) {
										const value = tag.substring(2);
										if (isFinite(value)) {
											values.push({ tag: "fs", value: Number(value) });
										}
									} else if (tag.startsWith("fax")) {
										const value = tag.substring(3);
										if (isFinite(value)) {
											values.push({ tag: "fax", value: Number(value) });
										}
									} else if (tag.startsWith("fay")) {
										const value = tag.substring(3);
										if (isFinite(value)) {
											values.push({ tag: "fay", value: Number(value) });
										}
									} else if (tag.startsWith("frx")) {
										const value = tag.substring(3);
										if (isFinite(value)) {
											values.push({ tag: "frx", value: Number(value) });
										}
									} else if (tag.startsWith("fry")) {
										const value = tag.substring(3);
										if (isFinite(value)) {
											values.push({ tag: "fry", value: Number(value) });
										}
									} else if (tag.startsWith("frz")) {
										const value = tag.substring(3);
										if (isFinite(value)) {
											values.push({ tag: "frz", value: Number(value) });
										}
									} else if (tag.startsWith("bord")) {
										const value = tag.substring(4);
										if (isFinite(value)) {
											values.push({ tag: "bord", value: Number(value) });
										}
									} else if (tag.startsWith("shad")) {
										const value = tag.substring(4);
										if (isFinite(value)) {
											values.push({ tag: "shad", value: Number(value) });
										}
									} else if (tag.startsWith("blur")) {
										const value = tag.substring(4);
										if (isFinite(value)) {
											values.push({ tag: "blur", value: Number(value) });
										}
									}
								});
							});
							
							const defaultTags = {};
							
							{	// 전후 프레임도 뭉쳤는지 확인 
								let last = shiftsBody[0];
								last.prevFrames = last.frames;
								for (let i = 1; i < shiftsBody.length; i++) {
									const event = shiftsBody[i];
									last.nextFrames = event.frames;
									event.prevFrames = last.frames;
								}
								last.nextFrames = last.frames;
							}
							
							shiftsBody.forEach((event) => {
								// 각 태그의 원래 값을 구해야 중간 변화량을 구할 수 있음
								let defaultStatus = null;
								let status = null;
								if (hasTransition) {
									status = defaultStatus = defaultTags[event.Style];
									if (status) {
										// 기존 객체는 유지하고 복사본을 써야 함
										status = JSON.parse(JSON.stringify(status));
										
									} else {
										status = {};
										const style = assFile.getStyle(event.Style);
										let color;
										color = style.PrimaryColour; status["c" ] = [ Number("0x"+color.substring(8,10)), Number("0x"+color.substring(6,8)), Number("0x"+color.substring(4,6)) ];
										status["1a"] = [Number("0x"+color.substring(2,4))];
										color = style.OutlineColour; status["3c"] = [ Number("0x"+color.substring(8,10)), Number("0x"+color.substring(6,8)), Number("0x"+color.substring(4,6)) ];
										status["3a"] = [Number("0x"+color.substring(2,4))];
										color = style.BackColour   ; status["4c"] = [ Number("0x"+color.substring(8,10)), Number("0x"+color.substring(6,8)), Number("0x"+color.substring(4,6)) ];
										status["4a"] = [Number("0x"+color.substring(2,4))];
										if (status["1a"][0] == status["3a"][0]
										 && status["1a"][0] == status["4a"][0]) {
											status["alpha"] = status["1a"];
											delete status["1a"];
											delete status["3a"];
											delete status["4a"];
										}
										status["fscx"] = [style.ScaleX];
										status["fscy"] = [style.ScaleY];
										status["fsp"] = [style.Spacing];
										status["fs"] = [style.Fontsize];
										status["fax"] = [0];
										status["fay"] = [0];
										status["frx"] = [0];
										status["fry"] = [0];
										status["frz"] = [style.Angle];
										status["bord"] = [style.Outline];
										status["shad"] = [style.Shadow];
										status["blur"] = [0];
										defaultTags[event.Style] = defaultStatus = JSON.parse(JSON.stringify(status));
									}
									{
										let i = 0;
										let j = 0;
										
										// 각 \t 태그 적용 직전 상태 반영하기
										// TODO: 서로 다른 \t 태그에서 같은 태그를 건드리는 경우까진 정상적으로 처리되지 않음
										//       예를 들어 \frz50\t(1000,2000,\frz100)\t(2000,3000,\frz300) 같은 입력이 있을 경우
										//       현재 상태로는 50-100-300이 아닌, 50-100,50-300으로 동작하게 됨 
										ts.forEach((t) => {
											for (; i <= t.i; (i++, j=0)) {
												const tags = tagTokens[i].tags;
												const limit = (i < t) ? tags.length : t.j;
												for (; j < limit; j++) {
													const tag = tags[j];
													if (tag.startsWith("c")) {
														if (tag.length == 1) {
															const color = defaultStatus.PrimaryColour;
															status["c" ] = [
																Number("0x"+color.substring(8,10))
															,	Number("0x"+color.substring(6, 8))
															,	Number("0x"+color.substring(4, 6))
															];
														} else if (tag.startsWith("c&H") && tag.endsWith("&") && tag.length == 10) {
															const value = tag.substring(3,9);
															if (isFinite("0x" + value)) {
																status["c"] = [
																	Number("0x"+value.substring(0,2))
																,	Number("0x"+value.substring(2,4))
																,	Number("0x"+value.substring(4,6))
																];
															}
														}
													} else if (tag.startsWith("3c")) {
														if (tag.length == 2) {
															const color = defaultStatus.OutlineColour;
															status["3c"] = [
																Number("0x"+color.substring(8,10))
															,	Number("0x"+color.substring(6, 8))
															,	Number("0x"+color.substring(4, 6))
															];
														} else if (tag.startsWith("3c&H") && tag.endsWith("&") && tag.length == 11) {
															const value = tag.substring(4,10);
															if (isFinite("0x" + value)) {
																status["3c"] = [
																	Number("0x"+value.substring(0,2))
																,	Number("0x"+value.substring(2,4))
																,	Number("0x"+value.substring(4,6))
																];
															}
														}
													} else if (tag.startsWith("4c")) {
														if (tag.length == 2) {
															const color = defaultStatus.BackColour;
															status["4c"] = [
																Number("0x"+color.substring(8,10))
															,	Number("0x"+color.substring(6, 8))
															,	Number("0x"+color.substring(4, 6))
															];
														} else if (tag.startsWith("4c&H") && tag.endsWith("&") && tag.length == 11) {
															const value = tag.substring(4,10);
															if (isFinite("0x" + value)) {
																status["4c"] = [
																	Number("0x"+value.substring(0,2))
																,	Number("0x"+value.substring(2,4))
																,	Number("0x"+value.substring(4,6))
																];
															}
														}
													} else if (tag.startsWith("1a")) {
														if (tag.length == 2) {
															if (status["alpha"]) {
																status["3a"] = status["alpha"];
																status["4a"] = status["alpha"];
																delete status["alpha"];
															}
															status["1a"] = 255 - Number("0x" + defaultStatus.PrimaryColour.substring(2,4));
														} else if (tag.startsWith("1a&H") && tag.endsWith("&") && tag.length == 7) {
															const value = tag.substring(4,6);
															if (isFinite("0x" + value)) {
																if (status["alpha"]) {
																	status["3a"] = status["alpha"];
																	status["4a"] = status["alpha"];
																	delete status["alpha"];
																}
																status["1a"] = [ Number("0x"+value) ];
															}
														}
													} else if (tag.startsWith("3a")) {
														if (tag.length == 2) {
															if (status["alpha"]) {
																status["1a"] = status["alpha"];
																status["4a"] = status["alpha"];
																delete status["alpha"];
															}
															status["3a"] = 255 - Number("0x" + defaultStatus.OutlineColour.substring(2,4));
														} else if (tag.startsWith("3a&H") && tag.endsWith("&") && tag.length == 7) {
															const value = tag.substring(4,6);
															if (isFinite("0x" + value)) {
																if (status["alpha"]) {
																	status["1a"] = status["alpha"];
																	status["4a"] = status["alpha"];
																	delete status["alpha"];
																}
																status["3a"] = [ Number("0x"+value) ];
															}
														}
													} else if (tag.startsWith("4a")) {
														if (tag.length == 2) {
															if (status["alpha"]) {
																status["1a"] = status["alpha"];
																status["3a"] = status["alpha"];
																delete status["alpha"];
															}
															status["4a"] = 255 - Number("0x" + defaultStatus.BackColour.substring(2,4));
														} else if (tag.startsWith("4a&H") && tag.endsWith("&") && tag.length == 7) {
															const value = tag.substring(4,6);
															if (isFinite("0x" + value)) {
																if (status["alpha"]) {
																	status["1a"] = status["alpha"];
																	status["3a"] = status["alpha"];
																	delete status["alpha"];
																}
																status["4a"] = [ Number("0x"+value) ];
															}
														}
													} else if (tag.startsWith("alpha")) {
														if (tag.length == 5) {
															if (status["alpha"]) {
																delete status["alpha"];
															}
															status["1a"] = 255 - Number("0x" + defaultStatus.PrimaryColour.substring(2,4));
															status["3a"] = 255 - Number("0x" + defaultStatus.OutlineColour.substring(2,4));
															status["4a"] = 255 - Number("0x" + defaultStatus.BackColour   .substring(2,4));
														} else if (tag.startsWith("alpha&H") && tag.endsWith("&") && tag.length == 10) {
															const value = tag.substring(7,9);
															if (isFinite("0x" + value)) {
																status["alpha"] = [ Number("0x"+value) ];
																if (status["1a"]) delete status["1a"];
																if (status["3a"]) delete status["3a"];
																if (status["4a"]) delete status["4a"];
															}
														}
													} else if (tag.startsWith("fscx")) {
														if (tag.length == 4) {
															status["fscx"] = defaultStatus.ScaleX;
														} else if (tag.startsWith("fscx")) {
															const value = tag.substring(4);
															if (isFinite(value)) {
																status["fscx"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("fscy")) {
														if (tag.length == 4) {
															status["fscy"] = defaultStatus.ScaleY;
														} else if (tag.startsWith("fscy")) {
															const value = tag.substring(4);
															if (isFinite(value)) {
																status["fscy"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("fsp")) {
														if (tag.length == 3) {
															status["fsp"] = defaultStatus.Spacing;
														} else if (tag.startsWith("fsp")) {
															const value = tag.substring(3);
															if (isFinite(value)) {
																status["fsp"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("fs")) {
														if (tag.length == 2) {
															status["fs"] = defaultStatus.Fontsize;
														} else if (tag.startsWith("fs")) {
															const value = tag.substring(2);
															if (isFinite(value)) {
																status["fs"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("fax")) {
														if (tag.length == 3) {
															status["fax"] = 0;
														} else if (tag.startsWith("fax")) {
															const value = tag.substring(3);
															if (isFinite(value)) {
																status["fax"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("fay")) {
														if (tag.length == 3) {
															status["fay"] = 0;
														} else if (tag.startsWith("fay")) {
															const value = tag.substring(3);
															if (isFinite(value)) {
																status["fay"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("frx")) {
														if (tag.length == 3) {
															status["frx"] = 0;
														} else if (tag.startsWith("frx")) {
															const value = tag.substring(3);
															if (isFinite(value)) {
																// 속성 지우고 덮어 써야 하므로 i, j 값도 기억
																status["frx"] = [ Number(value), i, j ];
															}
														}
													} else if (tag.startsWith("fry")) {
														if (tag.length == 3) {
															status["fry"] = 0;
														} else if (tag.startsWith("fry")) {
															const value = tag.substring(3);
															if (isFinite(value)) {
																// 속성 지우고 덮어 써야 하므로 i, j 값도 기억
																status["fry"] = [ Number(value), i, j ];
															}
														}
													} else if (tag.startsWith("frz")) {
														if (tag.length == 3) {
															status["frz"] = defaultStatus.Angle;
														} else if (tag.startsWith("frz")) {
															const value = tag.substring(3);
															if (isFinite(value)) {
																// 속성 지우고 덮어 써야 하므로 i, j 값도 기억
																status["frz"] = [ Number(value), i, j ];
															}
														}
													} else if (tag.startsWith("bord")) {
														if (tag.length == 4) {
															status["bord"] = defaultStatus.Outline;
														} else if (tag.startsWith("bord")) {
															const value = tag.substring(4);
															if (isFinite(value)) {
																status["bord"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("shad")) {
														if (tag.length == 4) {
															status["shad"] = defaultStatus.Shadow;
														} else if (tag.startsWith("shad")) {
															const value = tag.substring(4);
															if (isFinite(value)) {
																status["shad"] = [ Number(value) ];
															}
														}
													} else if (tag.startsWith("blur")) {
														if (tag.length == 4) {
															status["blur"] = 0;
														} else if (tag.startsWith("blur")) {
															const value = tag.substring(4);
															if (isFinite(value)) {
																status["blur"] = [ Number(value) ];
															}
														}
													}
												}
											}
											t.from = JSON.parse(JSON.stringify(status));
										});
									}
								}
								
								let text = "";
								
								if ((event.frames > 1 && event.prevFrames == 1 && event.nextFrames == 1) || event.frames > 3) {
									// 여러 프레임 동일 좌표
									// 전후 프레임도 뭉쳤으면 3프레임까진 2~3코마 작화로 간주하여 단일 프레임처럼 처리
									
									// \t 태그 시분할
									ts.forEach((t) => {
										const start = item.start + t.start;
										const end   = item.start + t.end;
										
										if (event.end <= start) {
											// \t 태그 시작 전
											event.tokens[t.i*2+1].tags[t.j] = "";
											
										} else if (event.start >= end) {
											// \t 태그 끝난 후
											event.tokens[t.i*2+1].tags[t.j] = "\\" + t.tags.join("\\");
											
										} else {
											// 중간 과정 \t 태그 재생성
											const length = t.end - t.start;
											let ratioFrom = 0;
											let ratioTo = 1;
											if (start < event.start && event.start < end) {
												ratioFrom = (event.start - start) / length;
											}
											if (start < event.end   && event.end   < end) {
												ratioTo   = (event.end   - start) / length;
											}
											const tagsFrom = [""];
											const tagsTo   = [""];
											t.values.forEach((tv) => {
												const isNumber = (typeof tv.value == "number");
												const valuesStart = status[tv.tag];
												const valuesEnd   = isNumber ? [tv.value] : tv.value;
												const valuesFrom = [];
												const valuesTo   = [];
												valuesEnd.forEach((value, i) => {
													valuesFrom.push(valuesStart[i] * (1 - ratioFrom) + value * ratioFrom);
													valuesTo  .push(valuesStart[i] * (1 - ratioTo  ) + value * ratioTo  );
												});
												if (isNumber) {
													tagsFrom.push(tv.tag + valuesFrom[0].toFixed(2));
													tagsTo  .push(tv.tag + valuesTo  [0].toFixed(2));
													if (valuesStart.length == 3) {
														// 속성 지우고 덮어 써야 하는 경우
														event.tokens[valuesStart[1]*2+1].tags[valuesStart[2]] = "";
													}
												} else {
													const tags = [];
													switch (tv.tag) {
														case "alpha": {
															if (status["alpha"]) {
																tags.push("alpha");
															} else {
																if (status["1a"] == status["3a"]
																 && status["1a"] == status["4a"]) {
																	// 1a/3a/4a 값이 같았으면 alpha로 통합
																	status["alpha"] = status["1a"];
																	delete status["1a"];
																	delete status["3a"];
																	delete status["4a"];
																	tags.push("alpha");
																} else {
																	// alpha 태그를 바로 적용 못 하고, 1a/3a/4a 분리해야 함
																	tags.push("1a", "3a", "4a");
																}
															}
															break;
														}
														case "1a":
														case "3a":
														case "4a": {
															if (status["alpha"]) {
																// 기존에 alpha로 합쳐져 있었으면 분리해야 함
																status["1a"] = status["3a"] = status["4a"] = status["alpha"];
																delete status["alpha"];
															}
															tags.push(tv.tag);
															break;
														}
														default: {
															tags.push(tv.tag);
														}
													}
													let tagFrom = "";
													let tagTo   = "";
													tags.forEach((tag) => {
														tagFrom += `\\${tag}&H`;
														tagTo   += `\\${tag}&H`;
														for (let i = 0; i < valuesFrom.length; i++) {
															tagFrom += Color.hex(Math.round(valuesFrom[i]));
															tagTo   += Color.hex(Math.round(valuesTo  [i]));
														}
														tagFrom += "&";
														tagTo   += "&";
													});
													tagsFrom.push(tagFrom.substring(1));
													tagsTo  .push(tagTo  .substring(1));
												}
											});
											event.tokens[t.i*2+1].tags[t.j] = tagsFrom.join("\\") + `\\t(\\${ tagsTo.join("\\") })`;
										}
									});

									// \fad 태그 시분할
									if (fad) {
										const fadeinEnd    = item.start + fad.in;
										const fadeoutStart = item.end   - fad.out;
										let fadeinTime = "";
										let fadeoutTime = "";
										let fadeinRatioFrom = 1;
										let fadeinRatioTo = 1;
										let fadeoutRatioFrom = 1;
										let fadeoutRatioTo = 1;
										if (event.start < fadeinEnd) {
											fadeinRatioFrom = (event.start - item.start) / fad.in;
											if (event.end < fadeinEnd) {
												fadeinRatioTo = (event.end - item.start) / fad.in;
											} else if (fadeinEnd < event.end) {
												fadeinTime = `0,${fadeinEnd - event.start},`;
											}
										}
										if (fadeoutStart < event.end) {
											fadeoutRatioTo = (item.end - event.end) / fad.out;
											if (fadeoutStart < event.start) {
												fadeoutRatioFrom = (item.end - event.start) / fad.out;
											} else if (event.start < fadeoutStart) {
												fadeoutTime = `${fadeoutStart - event.start},${event.end - event.start},`;
											}
										}
										
										// 페이드 시간이 온전히 정지한 시간 안에 들어가는 경우 페이드 태그로 처리
										if (fadeinRatioFrom == 0 && fadeinRatioTo == 1) {
											if (fadeoutRatioFrom == 1 && fadeoutRatioTo == 0) {
												// 페이드인/아웃 둘 다 포함되면 \shifts를 쓰는 의미 자체가 없긴 함
												event.tokens[fad.i*2+1].tags[fad.j] = `fad(${fad.in},${fad.out})`;
												fadeoutRatioTo = 1;
											} else {
												event.tokens[fad.i*2+1].tags[fad.j] = `fad(${fad.in},0)`;
											}
											fadeinRatioFrom = 1;
										} else if (fadeoutRatioFrom == 1 && fadeoutRatioTo == 0) {
											event.tokens[fad.i*2+1].tags[fad.j] = `fad(0,${fad.out})`;
											fadeoutRatioTo = 1;
										} else {
											event.tokens[fad.i*2+1].tags[fad.j] = "";
										}
										
										if (fadeinRatioFrom + fadeinRatioTo + fadeoutRatioFrom + fadeoutRatioTo < 4) {
											// 중간 과정 투명도 변화로 재생성
											{	// 맨 앞에 적용
												const tags = [];
												if (defaultStatus["alpha"]) {
													tags.push("alpha");
												} else {
													// 1a/3a/4a 각각 따로 계산
													tags.push("1a", "3a", "4a");
												}
												if (fadeinRatioFrom + fadeinRatioTo < 2) {
													if (fadeoutRatioFrom + fadeoutRatioTo < 2) {
														// 현재 싱크 범위에 페이드인/아웃 둘 다 존재
														let tag0 = "";
														let tag1 = "";
														let tag2 = "";
														tags.forEach((tag) => {
															tag0 += `\\${tag}&H${Color.hex(255 - Math.round((255 - defaultStatus[tag]) * fadeinRatioFrom))}&`;
															tag1 += `\\${tag}&H${Color.hex(defaultStatus[tag])}&`;
															tag2 += `\\${tag}&H${Color.hex(255 - Math.round((255 - defaultStatus[tag]) * fadeoutRatioTo ))}&`;
														});
														text = `{${tag0}\\t(${fadeinTime}${tag1})\\t(${fadeoutTime}${tag2})}`;
													} else {
														// 페이드인만 존제
														let tag0 = "";
														let tag1 = "";
														tags.forEach((tag) => {
															tag0 += `\\${tag}&H${Color.hex(255 - Math.round((255 - defaultStatus[tag]) * fadeinRatioFrom))}&`;
															tag1 += `\\${tag}&H${Color.hex(255 - Math.round((255 - defaultStatus[tag]) * fadeinRatioTo  ))}&`;
														});
														text = `{${tag0}\\t(${fadeinTime}${tag1})}`;
													}
												} else {
													// 페이드아웃만 존재
													let tag0 = "";
													let tag1 = "";
													tags.forEach((tag) => {
														tag0 += `\\${tag}&H${Color.hex(255 - Math.round((255 - defaultStatus[tag]) * fadeoutRatioFrom))}&`;
														tag1 += `\\${tag}&H${Color.hex(255 - Math.round((255 - defaultStatus[tag]) * fadeoutRatioTo  ))}&`;
													});
													text = `{${tag0}\\t(${fadeoutTime}${tag1})}`;
												}
											}
											// 중간에 있는 투명도 태그 대체
											if (fadeinRatioFrom + fadeinRatioTo < 2) {
												if (fadeoutRatioFrom + fadeoutRatioTo < 2) {
													// 현재 싱크 범위에 페이드인/아웃 둘 다 존재
													as.forEach((a) => {
														const tag0 = `\\${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * fadeinRatioFrom)) }&`;
														const tag1 = `\\${a.tag}&H${ Color.hex(a.value) }&`;
														const tag2 = `\\${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * fadeoutRatioTo )) }&`;
														event.tokens[a.i*2+1].tags[a.j] = `${tag0}\\t(${fadeinTime}${tag1})\\t(${fadeoutTime}${tag2})`;
													});
												} else {
													// 페이드인만 존제
													as.forEach((a) => {
														const tag0 = `\\${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * fadeinRatioFrom)) }&`;
														const tag1 = `\\${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * fadeinRatioTo  )) }&`;
														event.tokens[a.i*2+1].tags[a.j] = `${tag0}\\t(${fadeinTime}${tag1})`;
													});
												}
											} else {
												// 페이드아웃만 존재
												as.forEach((a) => {
													const tag0 = `\\${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * fadeoutRatioFrom)) }&`;
													const tag1 = `\\${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * fadeoutRatioTo  )) }&`;
													event.tokens[a.i*2+1].tags[a.j] = `${tag0}\\t(${fadeinTime}${tag1})`;
												});
											}
										}
									}
								} else {
									// 단일 프레임
									const time = (event.start + event.end) / 2;
									
									// \t 태그 시분할
									ts.forEach((t) => {
										const start = item.start + t.start;
										const end   = item.start + t.end;
										const time = (event.start + event.end) / 2;
										
										if (time <= start) {
											// \t 태그 시작 전
											event.tokens[t.i*2+1].tags[t.j] = "";
											
										} else if (time >= end) {
											// \t 태그 끝난 후
											event.tokens[t.i*2+1].tags[t.j] = "\\" + t.tags.join("\\");
											
										} else {
											// 중간 과정 태그 재생성
											const length = t.end - t.start;
											let ratio = (time - start) / length;
											const tagsFrame = [""];
											t.values.forEach((tv) => {
												const isNumber = (typeof tv.value == "number");
												const valuesStart = status[tv.tag];
												const valuesEnd   = isNumber ? [tv.value] : tv.value;
												const values = [];
												valuesEnd.forEach((value, i) => {
													values.push(valuesStart[i] * (1 - ratio) + value * ratio);
												});
												if (isNumber) {
													tagsFrame.push(tv.tag + values[0].toFixed(2));
													if (valuesStart.length == 3) {
														// 속성 지우고 덮어 써야 하는 경우
														event.tokens[valuesStart[1]*2+1].tags[valuesStart[2]] = "";
													}
												} else {
													const tags = [];
													switch (tv.tag) {
														case "alpha": {
															if (status["alpha"]) {
																tags.push("alpha");
															} else {
																if (status["1a"] == status["3a"]
																 && status["1a"] == status["4a"]) {
																	// 1a/3a/4a 값이 같았으면 alpha로 통합
																	status["alpha"] = status["1a"];
																	delete status["1a"];
																	delete status["3a"];
																	delete status["4a"];
																	tags.push("alpha");
																} else {
																	// alpha 태그를 바로 적용 못 하고, 1a/3a/4a 분리해야 함
																	tags.push("1a", "3a", "4a");
																}
															}
															break;
														}
														case "1a":
														case "3a":
														case "4a": {
															if (status["alpha"]) {
																// 기존에 alpha로 합쳐져 있었으면 분리해야 함
																status["1a"] = status["3a"] = status["4a"] = status["alpha"];
																delete status["alpha"];
															}
															tags.push(tv.tag);
															break;
														}
														default: {
															tags.push(tv.tag);
														}
													}
													let tagFrame = "";
													tags.forEach((tag) => {
														tagFrame = `\\${tag}&H`;
														for (let i = 0; i < values.length; i++) {
															tagFrame += Color.hex(Math.round(values[i]));
														}
														tagFrame += "&";
													});
													tagsFrame.push(tagFrame.substring(1));
												}
											});
											event.tokens[t.i*2+1].tags[t.j] = tagsFrame.join("\\");
										}
									});

									// \fad 태그 시분할
									if (fad) {
										const fadeinEnd = item.start + fad.in;
										const fadeoutStart = item.end - fad.out;
										let ratio = 1;
										if (time < fadeinEnd) {
											ratio = (time - item.start) / fad.in;
										} else if (fadeoutStart < time) {
											ratio = (item.end - time) / fad.out;
										}
										if (ratio < 1) {
											// 중간 과정 투명도 변화로 재생성
											{	// 맨 앞에 적용
												const tags = [];
												if (defaultStatus["alpha"]) {
													tags.push("alpha");
												} else {
													// 1a/3a/4a 각각 따로 계산
													tags.push("1a", "3a", "4a");
												}
												let tagFrame = "";
												tags.forEach((tag) => {
													tagFrame += `\\${tag}&H${ Color.hex(255 - Math.round((255 - defaultStatus[tag]) * ratio)) }&`;
												});
												text = `{${tagFrame}}`;
											}
											// 중간에 있는 투명도 태그 대체
											as.forEach((a) => {
												event.tokens[a.i*2+1].tags[a.j] = `${a.tag}&H${ Color.hex(255 - Math.round((255 - a.value) * ratio)) }&`;
											});
										}
										event.tokens[fad.i*2+1].tags[fad.j] = "";
									}
								}
								
								// 텍스트 재생성
								event.tokens.forEach((token, i) => {
									if (i % 2 == 0) {
										text += token.text;
									} else {
										text += "{" + token.tags.join("\\").replaceAll("\\\\", "\\").replaceAll("\\\\", "\\") + "}";
									}
								});
								event.Text = text.replaceAll("}{", "");
								delete event.frames;
								delete event.tokens;
							});
						}
						
					} else {
						let text = "";
						tokens.forEach((token, i) => {
							if (i % 2 == 0) {
								text += token.text;
							} else {
								// replaceAll("\\\\", "\\")는 없어지는 태그(zoom, shift, shake)의 군더더기 제거용인데
								// 하나씩만 쓰여야 하므로, 연속으로 들어가서 군더더기가 남는 경우는 무시
								text += "{" + token.tags.join("\\").replaceAll("\\\\", "\\") + "}";
							}
						});
						item.Text = text.replaceAll("}{", "");
						body.push(item);
					}
					
				} else {
					body.push(item);
				}
			}
		});
		assFile.getEvents().body = eventsBody = body;
	}
	
	// 원래의 스크립트 순서를 기준으로, 시간이 겹치는 걸 기준으로 레이어 재부여
	let forLayers = [];
	eventsBody.forEach((item) => {
		let forLayer = forLayers[item.Layer];
		if (!forLayer) {
			forLayers[item.Layer] = forLayer = [];
		}
		forLayer.push(item);
	});
	let checkeds = [];
	forLayers.forEach((forLayer) => {
		if (!forLayer) return;
		forLayer.forEach((item) => {
			let maxLayer = -1;
			checkeds.forEach((checked) => {
				if (item.start < checked.end && checked.start < item.end) {
					maxLayer = Math.max(maxLayer, checked.Layer);
				}
			});
			item.Layer = maxLayer + 1;
			checkeds.push(item);
		});
	});
	
	if (window.log) log("holdsToAss end", funcSince);
	
	if (orderByEndSync) {
		// 레이어 보장된 상태에서 종료싱크까지 정렬
		eventsBody.sort((a, b) => {
			let cmp = a.start - b.start;
			if (cmp == 0) {
				cmp = a.end - b.end;
			}
			return cmp;
		});
	} else {
		// 저장 시엔 레이어 순으로 정렬
		eventsBody.sort((a, b) => {
			let cmp = a.start - b.start;
			if (cmp == 0) {
				cmp = a.Layer - b.Layer;
			}
			return cmp;
		});
	}
	return assFile;
}
function reverseRotate(ox, oy, frx, fry, frz, px, py) {
	const oz = -312.5; // ASS 자막 원근 왜곡 기준 거리
	const dx = px - ox;
	const dy = py - oy;
	
	const degToRad = Math.PI / 180;
	const rx = frx * degToRad;
	const ry = fry * degToRad;
	const rz = frz * degToRad;
	
	// 기본 평면: z=0
	// frx 회전: (0, Math.sin(rx), Math.cos(rx))
	// fry 회전: ( -Math.sin(ry) * Math.cos(rx)
	//           ,  Math.sin(rx)
	//           ,  Math.cos(ry) * Math.cos(rx)
	//           )
	const A = -Math.sin(ry) * Math.cos(rx);
	const B =  Math.sin(rx);
	const C =  Math.cos(ry) * Math.cos(rx);
	// 새 평면: Ax + By + Cz = 0;
	
	let x=0, y=0, z=0;
	if (dx == 0) {
		// (0,0,oz)와 (0,dy,0)을 잇는 투시 직선
		// y / dy = (z-oz) / -oz
		
		// 새 평면과 직선의 교점
		//   z = oz - oz/dy*y
		//     B*y + C*oz - C*oz/dy*y = 0
		//     (B - C*oz/dy)*y + C*oz = 0
		//   y = -C*oz / (B - C*oz/dy)
		const bunmo = (B - C*oz/dy);
		if (Math.abs(bunmo) < 1e-6) {
			// 표현 불가능한 좌표
			return null;
		}
		y = -C * oz / bunmo;
		z = oz - oz/dy*y;
		
	} else {
		// (0,0,oz)와 (dx,dy,0)을 잇는 투시 직선
		// x / dx = y / dy = (z-oz) / -oz
		
		// 새 평면과 직선의 교점
		//   y = x * dy / dx = dy/dx*x
		//   z = oz - x*oz/dx = -oz/dx*x + oz
		//     A*x + B*dy/dx*x - C*oz/dx*x + C*oz = 0
		//     (A + B*dy/dx - C*oz/dx)*x + C*oz = 0
		//   x = -C*oz / (A + B*dy/dx - C*oz/dx);
		const bunmo = (A + B*dy/dx - C*oz/dx);
		if (Math.abs(bunmo) < 1e-6) {
			// 표현 불가능한 좌표
			return null;
		}
		x = -C * oz / bunmo;
		y = x * dy / dx;
		z = oz - x*oz/dx;
	}
	
	// 회전했을 때 해당 교점에 맞춰지는 좌표 역산
	let t;
	if (ry) {
		t = x * Math.cos(ry) + z * Math.sin(ry);
		z = z * Math.cos(ry) - x * Math.sin(ry);
		x = t;
	}
	if (rx) {
		t = y * Math.cos(rx) - z * Math.sin(rx);
		z = z * Math.cos(rx) + y * Math.sin(rx);
		y = t;
	}
	if (rz) {
		t = x * Math.cos(rz) - y * Math.sin(rz);
		y = y * Math.cos(rz) + x * Math.sin(rz);
		x = t;
	}
	
	// org 좌표에 더한 결과 반환
	return { x: ox+x, y: oy+y };
}

// \shifts 가우시안 커널 보정
function gaussianSmoothPath(shifts, maxRadius=6) {
	if (shifts.length <= 2) return shifts;
	
	return shifts.map((shift, i) => {
		if (i == 0 || i == shifts.length - 1) {
			return { x: shift.x, y: shift.y };
		}
		
		const radius = Math.min(maxRadius, Math.min(i, shifts.length - 1 - i));
		const sigma = Math.max(0.5, radius / 3);
		
		let smoothX = 0;
		let smoothY = 0;
		let totalWeight = 0;
		
		for (let k = -radius; k <= radius; k++) {
			const j = Math.min(Math.max(i + k, 0), shifts.length - 1);
			const weight = Math.exp(-(k * k) / (2 * sigma * sigma));

			smoothX += shifts[j].x * weight;
			smoothY += shifts[j].y * weight;
			totalWeight += weight;
		}
		const smooth = {
				x: Number((smoothX / totalWeight).toFixed(1))
			,	y: Number((smoothY / totalWeight).toFixed(1))
		};
		return smooth;
	});
}
function gaussianSmooth(shifts, key, maxRadius=6) {
	if (shifts.length <= 2) return shifts;
	
	return shifts.map((shift, i) => {
		if (i == 0 || i == shifts.length - 1) {
			return shift;
		}
		
		const radius = Math.min(maxRadius, Math.min(i, shifts.length - 1 - i));
		const sigma = Math.max(0.5, radius / 3);
		
		let smooth = 0;
		let totalWeight = 0;
		
		for (let k = -radius; k <= radius; k++) {
			const j = Math.min(Math.max(i + k, 0), shifts.length - 1);
			const weight = Math.exp(-(k * k) / (2 * sigma * sigma));
			
			smooth += shifts[j][key] * weight;
			totalWeight += weight;
		}
		shift[key] = Number(Number(smooth / totalWeight).toFixed(1));
		return shift;
	});
}

AssFile.getDefaultPos = function(style, playResX=1920, playResY=1080, an=0) {
	if (!an) an = style.Alignment;
	let pos = { x: 0, y: 0 };
	switch (an % 3) {
		case 1: // 왼쪽
			pos.x = style.MarginL;
			break;
		case 2: // 가운데
			pos.x = (playResX + style.MarginL - style.MarginR) / 2;
			break;
		case 0: // 오른쪽
			pos.x = playResX - style.MarginR;
			break;
	}
	switch (Math.floor((an - 1) / 3)) {
		case 0: // 아래
			pos.y = playResY - style.MarginV;
			break;
		case 1: // 가운데
			pos.y = playResY / 2;
			break;
		case 2: // 위
			pos.y = style.MarginV;
			break;
	}
	return pos;
}
AssEvent.parseKaraoke = function(text, style, playResX=1920, playResY=1080) {
	if (!style) {
		style = Subtitle.DefaultStyle;
	}
	
	let mode = 0; // 0: text / 1: tag / 2: \k
	let html = "<div style='width: fit-content;'><span data-k='0'>";
	
	let an = 0;
	let pos = null;
	let fad = null;
	let t = null;
	
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		switch (mode) {
			case 0: {
				if (c == '{') {
					// 태그 시작
					mode = 1;
				} else if (c == '\\' && text.length >= i && text[i+1] == 'N') {
					// 줄바꿈
					html += "</span></div><div style='width: fit-content;'><span>";
					i++;
				} else {
					// 문자열
					html += c;
				}
				break;
			}
			case 1: {
				if (c == '}') {
					// 태그 종료, 문자열
					mode = 0;
				} else if (c == '\\') {
					// \k 혹은 \kf 태그 여부 확인
					const remains = text.substring(i);
					if (remains.startsWith("\\k")) {
						i++;
						if (remains.startsWith("\\kf")) {
							i++;
						}
						html += "</span><span data-k='";
						mode = 2;
					} else if (!an && remains.startsWith("\\an") && remains.length > 3 && isFinite(remains[3])) {
						an = Number(remains[3]);
					} else if (!pos && remains.startsWith("\\pos(")) {
						const end = remains.indexOf(")");
						if (end > 0) {
							const values = remains.substring(5, end).split(",");
							if (values.length == 2 && isFinite(values[0]) && isFinite(values[1])) {
								pos = { x: Number(values[0]), y: Number(values[1]) };
							}
						}
					} else if (!fad && remains.startsWith("\\fad(")) {
						const end = remains.indexOf(")");
						if (end > 0) {
							const values = remains.substring(5, end).split(",");
							if (values.length == 2 && isFinite(values[0]) && isFinite(values[1])) {
								fad = [Number(values[0]), Number(values[1])];
							}
						}
					} else if (!fad && remains.startsWith("\\t(")) {
						const end = remains.indexOf(")");
						if (end > 0) {
							const values = remains.substring(3, end).split(",");
							if (values.length > 2 && isFinite(values[0]) && isFinite(values[1])) {
								t = [Number(values[0]), Number(values[1]), values.slice(2).join(",")];
							}
						}
					}
				} else {
					// 이외의 문자열 무시
				}
				break;
			}
			case 2: {
				if (isFinite(c)) {
					html += c;
				} else {
					// \k 태그 종료
					html += "'>";
					if (c == '}') {
						// 태그 종료, 문자열
						mode = 0;
					} else {
						// 태그 내부
						mode = 1;
					}
				}
				break;
			}
		}
	}
	html += "</span></div>";
	
	// 공백문자는 <span> 밖으로 꺼내서 글자 좌표 계산에서 제외함
	// 공백문자가 2개 이상 연속된 노래방 자막은 없다고 가정
	html = html.replaceAll(" </span>", "</span><span> </span>");
	html = html.replaceAll("　</span>", "</span><span>　</span>");
	
	if (!Subtitle.div) {
		Subtitle.div = document.createElement("div");
		Subtitle.div.style.position = "fixed";
		Subtitle.div.style.bottom = "200%";
		Subtitle.div.style.whiteSpace = "pre";
		document.body.append(Subtitle.div);
	}
	const div = Subtitle.div;
	div.style.fontFamily = style.Fontname;
	div.style.fontWeight = style.Bold ? "bold" : "";
	div.style.fontSize = `${ style.Fontsize * Subtitle.getFontRatio(style.Fontname) / (25.5 * 1.001) * 19.2 }px`;
	div.innerHTML = html;
	
	if (style.Fontname == "Meiryo") {
		// 예외처리 필요
		[...div.children].forEach((line) => {
			[...line.children].forEach((span) => {
				let html = "";
				const text = span.innerText;
				for (let i = 0; i < text.length; i++) {
					const c = text[i].charCodeAt();
					if (c < 255) {
						html += `<span style="font-size: 105%">${text[i]}</span>`;
					} else if ((11592 <= c && c <= 12687) || (44032 <= c && c <= 55203)) {
						html += `<span style="font-size: 95%">${text[i]}</span>`;
					} else {
						html += text[i];
					}
				}
				span.innerHTML = html;
			});
		});
	}
	
	if (!an) {
		// 스타일 기본 정렬
		an = style.Alignment;
	}
	if (!pos) {
		// 스타일 기본 좌표
		pos = AssFile.getDefaultPos(style, playResX, playResY, an);
	}
	
	const ks = [];
	let height = 0;
	[...div.children].forEach((line) => {
		let left = 0;
		switch (an % 3) {
			case 2: // 가운데
				left = (div.offsetWidth - line.offsetWidth) / 2;
				break;
			case 0: // 오른쪽
				left = (div.offsetWidth - line.offsetWidth);
				break;
		}
		let last = {time: 0};
		[...line.children].forEach((span) => {
			if (!span.innerText) {
				last.time += Number(span.getAttribute("data-k"))
				return;
			}
			ks.push(last = {
					time: Number(span.getAttribute("data-k"))
				,	text: span.innerText
				,	top: height
				,	left: left + span.offsetLeft
				,	width: span.offsetWidth
			});
		});
		height += (line.innerText ? 1 : 0.5) * style.Fontsize;
	});
	
	{	// \an7 기준으로 재계산
		switch (an % 3) {
			case 2: // 가운데
				pos.x -= div.offsetWidth / 2;
				break;
			case 0: // 오른쪽
				pos.x -= div.offsetWidth;
				break;
		}
		switch (Math.floor((an - 1) / 3)) {
			case 0: // 아래
				pos.y -= height;
				break;
			case 1: // 가운데
				pos.y -= height / 2;
				break;
		}
	}
	
	return { x: pos.x, y: pos.y, fad: fad, t: t, ks: ks };
}
function toClip(poss) {
	const values = ["m", poss[0][0].toFixed(1), poss[0][1].toFixed(1), "l"];
	for (let i = 1; i < poss.length; i++) {
		values.push(poss[i][0].toFixed(1));
		values.push(poss[i][1].toFixed(1));
	}
	return `\\clip(${values.join(" ")})`;
}
AssFile.prototype.gradation = function() {
	let w = 1920;
	let h = 1080;
	this.getInfo().body.forEach((info) => {
		switch (info.key) {
			case "PlayResX": w = Number(info.value); break;
			case "PlayResY": h = Number(info.value); break;
		}
	});
	
	let defaultPoss = {};
	let count = 0;
	const events = [];
	
	this.getEvents().body.forEach((origin) => {
		let text = origin.Text;
		
		let grdBegin = text.indexOf("\\grd(");
		if (grdBegin < 0) {
			events.push(origin);
			return;
		}
		
		// 이미 \clip이 존재하는 경우를 먼저 확인
		// \iclip은 고려하지 않음
		let clip = null;
		let clipBegin = text.indexOf("\\clip(");
		let clipEnd = clipBegin;
		if (clipBegin >= 0) {
			clipEnd = text.indexOf(")", clipBegin + 5);
			if (clipEnd > clipBegin) {
				const value = text.substring(clipBegin + 6, clipEnd).trim().replaceAll("  ", " ");
				let values = value.split(",");
				if (values.length == 4
				 && isFinite(values[0])
				 && isFinite(values[1])
				 && isFinite(values[2])
				 && isFinite(values[3])
				) {
					const x1 = Number(values[0]);
					const y1 = Number(values[1]);
					const x2 = Number(values[2]);
					const y2 = Number(values[3]);
					clip = [[x1,y1],[x2,y1],[x2,y2],[x1,y2]];
				} else {
					clip = [];
					values = value.split(" ");
					let last = [];
					let b = 0;
					values.forEach((v) => {
						if (isFinite(v)) {
							if (b) { // 베지에 곡선 무시
								b--;
								return;
							}
							v = Number(v);
							if (last.length != 1) {
								clip.push(last = [v]);
							} else {
								last.push(v);
							}
							
						} else if (v == "b") {
							b = 4;
						}
					});
					if (last.length == 1) {
						// 마지막에 좌표쌍 못 만든 값은 제거
						clip.pop();
					}
				}
				
				// \clip 제거 후 \grd 위치 재확인
				text = text.substring(0, clipBegin) + text.substring(clipEnd + 1);
				grdBegin = text.indexOf("\\grd(");
			}
		}
		
		grdBegin += 5;
		
		let depth = 1;
		let grdEnd = grdBegin;
		for (; grdEnd < text.length; grdEnd++) {
			if (text[grdEnd] == "(") {
				depth++;
			} else if (text[grdEnd] == ")") {
				depth--;
				if (depth == 0) {
					break;
				}
			}
		}
		const params = text.substring(grdBegin, grdEnd).split(",");
		if (params.length < 4) {
			events.push(origin);
			return;
		}
		
		// \pos(x,y) 중간에 쉼표가 있어서 분할된 걸 합쳐야 함
		const points = [
			`${params[0]},${params[1]}`
		,	`${params[2]},${params[3]}`
		];
		let deg = 0;
		let px = 10;
		if (params.length > 4 && isFinite(params[4])) {
			deg = Number(params[4]);
		}
		if (params.length > 5 && isFinite(params[5])) {
			px = Math.max(Number(params[5]), 5);
		}
		let gClips = [];
		
		let prev = text.substring(0, grdBegin-5);
		let next = text.substring(grdEnd+1);
		
		const grd = [{}, {}];
		for (let i = 0; i < 2; i++) {
			const tags = points[i].split("\\");
			for (let j = 1; j < tags.length; j++) {
				const tag = tags[j];
				let c = null;
				let v = null;
				if (tag.startsWith("pos(")) {
					const end = tag.indexOf(")");
					if (end > 0) {
						const pos = tag.substring(4, end).split(",");
						if (pos.length == 2 && isFinite(pos[0]) && isFinite(pos[1])) {
							grd[i].x = Number(pos[0]);
							grd[i].y = Number(pos[1]);
						}
					}
				} else if (tag.startsWith("c&H")) {
					if (tag.length == 10 && tag[9] == "&") {
						c = "c";
						v = tag.substring(3, 9);
					}
				} else if (tag.startsWith("2c&H")
				        || tag.startsWith("3c&H")
				        || tag.startsWith("4c&H")) {
					if (tag.length == 11 && tag[10] == "&") {
						c = tag.substring(0, 2);
						v = tag.substring(4, 10);
					}
				} else if (tag.startsWith("1a&H")
				        || tag.startsWith("2a&H")
				        || tag.startsWith("3a&H")
				        || tag.startsWith("4a&H")) {
					if (tag.length == 7 && tag[7] == "&") {
						c = tag.substring(0, 2);
						v = tag.substring(4, 6);
					}
				} else if (tag.startsWith("alpha&H")) {
					if (tag.length == 10 && tag[7] == "&") {
						c = "alpha";
						v = tag.substring(7, 9);
					}
				}
				if (c && v && isFinite("0x" + v)) {
					if (v.length == 2) {
						grd[i][c] = Number("0x" + v);
					} else {
						grd[i][c] = {
								b: Number("0x" + v.substring(0,2))
							,	g: Number("0x" + v.substring(2,4))
							,	r: Number("0x" + v.substring(4,6))
						};
					}
				}
			}
		}
		const cKeys = [];
		const aKeys = [];
		if (grd[0][ "c"] && grd[1][ "c"]) cKeys.push( "c");
		if (grd[0]["2c"] && grd[1]["2c"]) cKeys.push("2c");
		if (grd[0]["3c"] && grd[1]["3c"]) cKeys.push("3c");
		if (grd[0]["4c"] && grd[1]["4c"]) cKeys.push("4c");
		if (grd[0]["1a"] && grd[1]["1a"]) aKeys.push("1a");
		if (grd[0]["2a"] && grd[1]["2a"]) aKeys.push("2a");
		if (grd[0]["3a"] && grd[1]["3a"]) aKeys.push("3a");
		if (grd[0]["4a"] && grd[1]["4a"]) aKeys.push("4a");
		if (grd[0]["alpha"] && grd[1]["alpha"]) aKeys.push("alpha");
		if (cKeys.length + aKeys.length == 0) return;
		
		// 그라데이션 처리 카운트
		count++;
		
		// 레이어 번호가 겹치기 때문에, 좌표 태그가 없었으면 스타일 기본 좌표로 고정해야 함
		if ((prev.indexOf("\\pos(") < 0)
		 && (next.indexOf("\\pos(") < 0)
		 && (prev.indexOf("\\move(") < 0)
		 && (next.indexOf("\\move(") < 0)
		) {
			if (defaultPoss[origin.Style]) {
				prev += defaultPoss[origin.Style];
			} else {
				// \an 태그로 정렬 지정했을 수 있음
				let an = 0;
				let index = prev.indexOf("\\an");
				if ((index > 0) && (prev.length > index+3) && isFinite(prev[index+3])) {
					an = Number(prev[index+3]);
				}
				if (an == 0) {
					let index = next.indexOf("\\an");
					if ((index > 0) && (next.length > index+3) && isFinite(next[index+3])) {
						an = Number(next[index+3]);
					}
				}
				const style = this.getStyle(origin.Style);
				const pos = AssFile.getDefaultPos(style, w, h, an);
				const defaultPos = `\\pos(${pos.x},${pos.y})`;
				prev += defaultPos;
				
				// \an 영향 없을 때만 스타일 기본 좌표 기억
				if (an == 0 || an == style.Alignment) {
					defaultPoss[origin.Style] = defaultPos;
				}
			}
		}
		
		while (deg < 0) deg += 180;
		deg = 180 - (deg % 180); // 좌표평면과 y축 방향이 반대임
		const r = deg / 180 * Math.PI;
		
		let sin = Math.sin(r);
		let cos = Math.cos(r);
		let tan = Math.tan(r);
		if (cos < 0) {
			sin = -sin;
			cos = -cos;
		}
		
		// 영상 대각선 각도를 기준으로 구분
		// 각 \clip 영역의 합계를 화면 면적의 2배 미만으로 억제
		if (Math.abs(tan) < (h / w)) {
			// 가로 그라데이션
			let c1 = grd[0].x + (grd[0].y * tan);
			let c2 = grd[1].x + (grd[1].y * tan);
			if (c2 < c1) {
				const g = grd[0];
				grd[0] = grd[1];
				grd[1] = g;
				const c = c1;
				c1 = c2;
				c2 = c;
			}
			const reverse = cos < 0;
			const dx = (reverse ? -px : px) / cos;
			const hx = h * tan;
			
			let c = c1;
			if (reverse) {
				if (c < hx) {
					gClips = [
					[	[0   , 0]
					,	[c   , 0]
					,	[c-hx, h]
					]];
				} else {
					gClips = [
					[	[0   , 0]
					,	[c   , 0]
					,	[c-hx, h]
					,	[0   , h]
					]];
				}
			} else {
				if (c < 0) {
					gClips = [
					[	[c   , 0]
					,	[c-hx, h]
					,	[0   , h]
					]];
				} else {
					gClips = [
					[	[0   , 0]
					,	[c   , 0]
					,	[c-hx, h]
					,	[0   , h]
					]];
				}
			}
			if (clip && clip.length) {
				gClips = polygonClipping.intersection(gClips, [clip]);
			} else {
				gClips = [gClips];
			}
			if (gClips.length) {
				let afterClip = "";
				cKeys.forEach((key) => {
					const color = grd[0][key];
					afterClip += `\\${key}&H${Color.hex(color.b)}${Color.hex(color.g)}${Color.hex(color.r)}&`;
				});
				aKeys.forEach((key) => {
					const alpha = grd[0][key];
					afterClip += `\\${key}&H${Color.hex(alpha)}&`;
				});
				afterClip += next;
				gClips.forEach((gClip) => {
					let event = new AssEvent(origin.start, origin.end, origin.Style, `${prev}${toClip(gClip[0])}${afterClip}`);
					event.Effect = "jmk";
					events.push(event);
				});
			}
			
			for (; c < c2; c+=dx) {
				const ratio = (c-c1) / (c2-c1);
				gClips = [
				[	[c      , 0]
				,	[c-hx   , h]
				,	[c-hx+dx, h]
				,	[c   +dx, 0]
				]];
				if (clip && clip.length) {
					gClips = polygonClipping.intersection(gClips, [clip]);
				} else {
					gClips = [gClips];
				}
				if (gClips.length) {
					let afterClip = "";
					cKeys.forEach((key) => {
						const color0 = grd[0][key];
						const color1 = grd[1][key];
						const b = (color1.b-color0.b) * ratio + color0.b;
						const g = (color1.g-color0.g) * ratio + color0.g;
						const r = (color1.r-color0.r) * ratio + color0.r;
						afterClip += `\\${key}&H${Color.hex(b)}${Color.hex(g)}${Color.hex(r)}&`;
					});
					aKeys.forEach((key) => {
						const alpha = (grd[1][key]-grd[0][key]) * ratio + grd[0][key];
						afterClip += `\\${key}&H${Color.hex(alpha)}&`;
					});
					afterClip += next;
					gClips.forEach((gClip) => {
						let event = new AssEvent(origin.start, origin.end, origin.Style, `${prev}${toClip(gClip[0])}${afterClip}`);
						event.Effect = "jmk";
						events.push(event);
					});
				}
			}
			
			if (reverse) {
				if (c < w) {
					gClips = [
					[	[c   , 0]
					,	[w   , 0]
					,	[w   , h]
					,	[c-hx, h]
					]];
				} else {
					gClips = [
					[	[c   , 0]
					,	[w   , h]
					,	[c-hx, h]
					]];
				}
			} else {
				if (c-hx < w) {
					gClips = [
					[	[c   , 0]
					,	[w   , 0]
					,	[w   , h]
					,	[c-hx, h]
					]];
				} else {
					gClips = [
					[	[c   , 0]
					,	[w   , 0]
					,	[c-hx, h]
					]];
				}
			}
			if (clip && clip.length) {
				gClips = polygonClipping.intersection(gClips, [clip]);
			} else {
				gClips = [gClips];
			}
			if (gClips.length) {
				let afterClip = "";
				cKeys.forEach((key) => {
					const color = grd[1][key];
					afterClip += `\\${key}&H${Color.hex(color.b)}${Color.hex(color.g)}${Color.hex(color.r)}&`;
				});
				aKeys.forEach((key) => {
					const alpha = grd[1][key];
					afterClip += `\\${key}&H${Color.hex(alpha)}&`;
				});
				afterClip += next;
				gClips.forEach((gClip) => {
					let event = new AssEvent(origin.start, origin.end, origin.Style, `${prev}${toClip(gClip[0])}${afterClip}`);
					event.Effect = "jmk";
					events.push(event);
				});
			}
			
		} else {
			// 세로 그라데이션
			const cot = 1 / tan;
			let c1 = grd[0].y + cot * grd[0].x;
			let c2 = grd[1].y + cot * grd[1].x;
			if (c2 < c1) {
				const g = grd[0];
				grd[0] = grd[1];
				grd[1] = g;
				const c = c1;
				c1 = c2;
				c2 = c;
			}
			const reverse = sin < 0;
			const dy = (reverse ? -px : px) /sin;
			const wy = w * cot;
			
			let c = c1;
			if (reverse) {
				if (c < 0) {
					gClips = [
					[	[w, 0   ]
					,	[w, c-wy]
					,	[0, c   ]
					]];
				} else {
					gClips = [
					[	[w, 0   ]
					,	[w, c-wy]
					,	[0, c   ]
					,	[0, 0   ]
					]];
				}
			} else {
				if (c-wy < 0) {
					gClips = [
					[	[0, 0   ]
					,	[w, c-wy]
					,	[0, c   ]
					]];
				} else {
					gClips = [
					[	[0, 0   ]
					,	[w, 0   ]
					,	[w, c-wy]
					,	[0, c   ]
					]];
				}
			}
			if (clip && clip.length) {
				gClips = polygonClipping.intersection(gClips, [clip]);
			} else {
				gClips = [gClips];
			}
			if (gClips.length) {
				let afterClip = "";
				cKeys.forEach((key) => {
					const color = grd[0][key];
					afterClip += `\\${key}&H${Color.hex(color.b)}${Color.hex(color.g)}${Color.hex(color.r)}&`;
				});
				aKeys.forEach((key) => {
					const alpha = grd[0][key];
					afterClip += `\\${key}&H${Color.hex(alpha)}&`;
				});
				afterClip += next;
				gClips.forEach((gClip) => {
					let event = new AssEvent(origin.start, origin.end, origin.Style, `${prev}${toClip(gClip[0])}${afterClip}`);
					event.Effect = "jmk";
					events.push(event);
				});
			}
			
			for (; c < c2; c+=dy) {
				const ratio = (c-c1) / (c2-c1);
				gClips = [
				[	[0, c      ]
				,	[w, c-wy   ]
				,	[w, c-wy+dy]
				,	[0, c   +dy]
					]];
				if (clip && clip.length) {
					gClips = polygonClipping.intersection(gClips, [clip]);
				} else {
					gClips = [gClips];
				}
				if (gClips.length) {
					let afterClip = "";
					cKeys.forEach((key) => {
						const color0 = grd[0][key];
						const color1 = grd[1][key];
						const b = (color1.b-color0.b) * ratio + color0.b;
						const g = (color1.g-color0.g) * ratio + color0.g;
						const r = (color1.r-color0.r) * ratio + color0.r;
						afterClip += `\\${key}&H${Color.hex(b)}${Color.hex(g)}${Color.hex(r)}&`;
					});
					aKeys.forEach((key) => {
						const alpha = (grd[1][key]-grd[0][key]) * ratio + grd[0][key];
						afterClip += `\\${key}&H${Color.hex(alpha)}&`;
					});
					afterClip += next;
					gClips.forEach((gClip) => {
						event = new AssEvent(origin.start, origin.end, origin.Style, `${prev}${toClip(gClip[0])}${afterClip}`);
						event.Effect = "jmk";
						events.push(event);
					});
				}
			}
			
			if (reverse) {
				if (c-wy < h) {
					gClips = [
					[	[0, c   ]
					,	[w, c-wy]
					,	[w, h   ]
					,	[0, h   ]
					]];
				} else {
					gClips = [
					[	[0, c   ]
					,	[w, c-wy]
					,	[0, h   ]
					]];
				}
			} else {
				if (c < h) {
					gClips = [
					[	[0, c   ]
					,	[w, c-wy]
					,	[w, h   ]
					,	[0, h   ]
					]];
				} else {
					gClips = [
					[	[0, c   ]
					,	[w, c-wy]
					,	[w, h   ]
					]];
				}
			}
			if (clip && clip.length) {
				gClips = polygonClipping.intersection(gClips, [clip]);
			} else {
				gClips = [gClips];
			}
			if (gClips.length) {
				let afterClip = "";
				cKeys.forEach((key) => {
					const color = grd[1][key];
					afterClip += `\\${key}&H${Color.hex(color.b)}${Color.hex(color.g)}${Color.hex(color.r)}&`;
				});
				aKeys.forEach((key) => {
					const alpha = grd[1][key];
					afterClip += `\\${key}&H${Color.hex(alpha)}&`;
				});
				afterClip += next;
				gClips.forEach((gClip) => {
					event = new AssEvent(origin.start, origin.end, origin.Style, `${prev}${toClip(gClip[0])}${afterClip}`);
					event.Effect = "jmk";
					events.push(event);
				});
			}
		}
	});
	
	// 카운트 없으면 교체할 필요 없음
	if (count) {
		this.getEvents().body = events;
	}
}

{	// Automation은 뷰어에서도 쓰이므로, eval 취약점 해소를 위해 별도의 worker 선언
	let workerResolver = null;
	let workerRejecter = null;
	const workerCode = () => {
		style = null;
		events = [];
		self.onmessage = async function(e) {
			if (!e.data || !e.data.msg || !e.data.msg.func) {
				self.postMessage({ ok: false, err: "invalid message" });
				return;
			}
			
			try {
				let result = e.data.msg.func;
				const v = e.data.msg.values;
				switch (e.data.msg.func) {
					case "setStyle": {
						style = v[0];
						break;
					}
					case "setFunc": {
						forLine = () => {};
						forChar = () => {};
						eval(v[0]);
						break;
					}
					case "forLine": {
						events = [];
						forLine(v[0], v[1]);
						break;
					}
					case "forChar": {
						forChar(v[0], v[1], v[2], v[3], v[4]);
						break;
					}
					case "events": {
						result = self.events;
					}
				}
				self.postMessage({ ok: true, result: result });
				
			} catch (e) {
				self.postMessage({ ok: false, err: e });
			}
		};
	};
	const worker = new Worker(URL.createObjectURL(new Blob([`
		rand = ${rand.toString()};
		Color = ${Color.toString()};
		Color.v = ${Color.v.toString()};
		Color.c = ${Color.c.toString()};
		Color.hex = ${Color.hex.toString()};
		AssEvent = function(start, end, style, text, layer=0) {
			this.start = start;
			this.end   = end  ;
			this.style = style;
			this.text  = text ;
			this.layer = layer;
		};
		(${workerCode.toString()})()`
	], { type: "application/javascript" })));
	worker.onmessage = function(e) {
		if (e.data.ok) {
			if (workerResolver) workerResolver(e.data.result);
		} else {
			if (workerRejecter) workerRejecter(e.data.err);
		}
		workerResolver = null;
		workerRejecter = null;
	};
	worker.enerror = function(err) {
		if (workerRejecter) {
			workerRejecter(err);
		}
		workerResolver = null;
		workerRejecter = null;
	};
	AssFile.callAutomationWorker = (msg) => {
		return new Promise((resolve, reject) => {
			workerResolver = resolve;
			workerRejecter = reject;
			worker.postMessage({ msg });
		});
	}
}

AssFile.prototype.automation = async function(styleName, script) {
	if (!styleName || !script) {
		return;
	}
	const callWorker = AssFile.callAutomationWorker;
	
	let playResX = 1920;
	let playResY = 1080;
	this.getInfo().body.forEach((info) => {
		switch (info.key) {
			case "PlayResX": playResX = Number(info.value); break;
			case "PlayResY": playResY = Number(info.value); break;
		}
	});
	const style = this.getStyle(styleName) ?? Subtitle.DefaultStyle;
	delete style.origin; // 자동화는 마지막 단계이므로, 불필요한 잔여 DOM 객체 있었으면 삭제
	await callWorker({ func: "setStyle", values: [style] });
	const events = [];
	
	try {
		await callWorker({ func: "setFunc", values: [script] });
		
		const body = this.getEvents().body;
		for (const origin of body) {
			if (origin.Style != styleName
			 || origin.Effect == "jmk" // 이중 자동화 방지
			 || origin.Text.indexOf("\\k") < 0) {
				// 작업 대상 아님
				events.push(origin);
				continue;
			}
			const count = events.length;
			
			const info = AssEvent.parseKaraoke(origin.Text, style, playResX, playResY);
			{
				origin.isOrigin = true;
				await callWorker({ func: "forLine", values: [origin, info] });
				
				let kStart = origin.start;
				for (let i = 0; i < info.ks.length; i++) {
					const k = info.ks[i];
					// 공백문자만 있으면 효과는 제외해야 하지만, 시간값은 차지할 수 있어서 ks 배열에는 들어감
					if (k.text.trim()) {
						await callWorker({ func: "forChar", values: [origin, info, kStart, k, i] });
					}
					kStart += k.time * 10;
				}
			}
			
			let layer = origin.Layer;
			const add = Subtitle.optimizeSync(origin.start) - origin.start;
			const generatedEvents = await callWorker({ func: "events" });
			for (let i = 0; i < generatedEvents.length; i++) {
				const ge = generatedEvents[i];
				let event = origin;
				
				if (ge.isOrigin) {
					events.push(event);
					origin.Effect = "jmk";
					
				} else {
					events.push(event = new AssEvent(ge.start, ge.end, ge.style, ge.text));
					
					if ((event.Text.indexOf("\\pos(") > 0)
					 || (event.Text.indexOf("\\move(") > 0)
					) {
						// 좌표값 있으면 원본과 동일 레이어 사용
						event.Layer = origin.Layer;
					} else {
						// 좌표값 없으면 레이어 번호 새로 부여
						event.Layer = ++layer;
					}
					
					// 자동 생성 스크립트라는 기록 남기기
					event.Effect = "jmk";
					
					// 자동 생성 싱크는 프레임 싱크 정보가 없을 수 있으므로, 해당 로직을 거치지 않은 값으로 재계산
					if (event.start != origin.start && event.start != origin.end) {
						event.Start = AssEvent.timeToAssTime(event.start + add); 
					}
					if (event.end != origin.start && event.end != origin.end) {
						event.End = AssEvent.timeToAssTime(event.end + add); 
					}
				}
				
				if (info.fad) {
					if (event.start == origin.start) {
						if (event.end == origin.end) {
							event.Text = (`{\\fad(${info.fad[0]},${info.fad[1]})}` + event.Text).replaceAll("}{", "");
						} else if (info.fad[0]) {
							event.Text = (`{\\fad(${info.fad[0]},0)}` + event.Text).replaceAll("}{", "");
						}
					} else if (info.fad[1] && event.end == origin.end) {
						event.Text = (`{\\fad(0,${info.fad[1]})}` + event.Text).replaceAll("}{", "");
					}
				}
				if (info.t) {
					if ((info.t[0] < event.end - origin.start)
					 && (event.start - origin.end < info.t[1])
					) {
						const past = event.start - origin.start;
						event.Text = (`{\\t(${info.t[0] - past},${info.t[1] - past},${info.t[2]})}` + event.Text).replaceAll("}{", "");
					}
				}
			}
		}
		this.getEvents().body = events;
	} catch (e) {
		alert(`ASS 자동화 스크립트(${styleName})에 문제가 있습니다.\n\n${e}`);
		console.log(e);
	}
}
