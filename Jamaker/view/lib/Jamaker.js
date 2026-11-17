import "./MenuStrip.js";
import "./Subtitle.Converter.js";
import "./AutoCompleteCodeMirror.js";
import "./SmiEditor.js";
import "./AssEditor.js";
import "./highlight/cm/javascript.js";

{
	document.head.querySelectorAll("link").forEach((el) => {
		if (el.href.endsWith('/webview.css')) {
			el.remove();
		}
	});
	
	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = new URL("./Jamaker.css", import.meta.url).href;
	document.head.append(link);
}

// TODO: time 부분은 SmiEditor 쪽에서 선언하는 게 맞으려나...?
window.time = 0;

window.menustrip = null;

window.tabs = [];
window.tabIndex = 0;
window.tabToCloseAfterRun = null;

window.autoSaveTemp = null;

window.autoFindSync = false;

// C# 쪽에서 호출
window.refreshTime = function(now) {
	if (time != now) {
		time = now;
		if (autoFindSync && tabs.length) {
			const tab = tabs[tabIndex];
			if (tab) {
				if (tab.holdIndex < 0) {
					tab.assHold.findSync();
				} else {
					tab.holds[tab.holdIndex].findSync();
				}
			}
		}
	}
}

window.Tab = function(text, path) {
	this.area = SmiEditor.tabPreset.cloneNode(true);
	this.holdSelector = this.area.querySelector(".hold-selector");
	this.holdArea     = this.area.querySelector(".holds");
	this.holdResizer  = this.area.querySelector(".hold-resizer");
	this.holds = [];
	this.holdIndex = 0;
	this.lastHold = 1;
	this.path = path;
	
	const tab = this;
	
	{	const holds = SmiFile.textToHolds(text);
		{
			const hold = holds[0];
			if (hold.ass) {
				this.assFile = new AssFile(hold.ass);
			}
			hold.ass = [];
			
			if (!Subtitle.video.path) {
				if (hold.fs) {
					Subtitle.video.fs = hold.fs;
					if (hold.kfs) {
						Subtitle.video.kfs = hold.kfs;
					}
					afterSetFkf();
				}
			}
			delete hold.fs;
			delete hold.kfs;
		}
		for (let i = 1; i < holds.length; i++) {
			holds[i].ass = [];
		}
		const assHold = tab.assHold = new SmiEditor();
		{
			assHold.isAssHold = true;
			
			tab.holdSelector.append(assHold.selector = document.createElement("div"));
			assHold.selector.classList.add("selector", "ass-only");
			eData(assHold.selector, { hold: assHold });
			{	const holdName = document.createElement("div");
				holdName.classList.add("hold-name");
				const span = document.createElement("span");
				span.innerText = "ASS 추가 스크립트";
				holdName.append(span);
				assHold.selector.append(holdName);
			}
			assHold.selector.title = "ASS 추가 스크립트";
			assHold.owner = tab;
			
			assHold.area.innerHTML = "";
			assHold.area.classList.add("ass-hold");
			assHold.area.append(SmiEditor.assHoldPreset.cloneNode(true));
			tab.holdArea.append(assHold.area);
			
			const tabs = assHold.area.querySelector(".ass-tab-selector").children;
			assHold.assEditor = new AssEditor(assHold.area.querySelector(".ass-editor"));
			assHold.assEditor.onUpdate = function() {
				if (this.isSaved) {
					assHold.selector.classList.remove("not-saved");
				} else {
					assHold.selector.classList.add   ("not-saved");
				}
				tabs[1].innerText = "Events" + ((this.syncs.length > 0) ? `(${this.syncs.length})` : "");
				tab.onChangeSaved();
			};
			const resEditor = assHold.area.querySelector(".tab-ass-resolution");
			tab.area.querySelector("div.tab-ass-appends button.btn-edit-res").addEventListener("click", () => {
				const x = assHold.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
				const y = assHold.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
				if (!isFinite(x) || !isFinite(y)) {
					alert("원본 해상도 정보가 없습니다.");
					return;
				}
				resEditor.querySelector("input[name=origin-w]").value = x;
				resEditor.querySelector("input[name=origin-h]").value = y;
				resEditor.querySelector("input[name=player-w]").value = Subtitle.video.width;
				resEditor.querySelector("input[name=player-h]").value = Subtitle.video.height;
				resEditor.querySelector("input[name=target-w]").value = Subtitle.video.width;
				resEditor.querySelector("input[name=target-h]").value = Subtitle.video.height;
				assHold.area.classList.add("res");
			});
			resEditor.querySelector(".btn-close-popup").addEventListener("click", () => {
				assHold.area.classList.remove("res");
			});
			resEditor.querySelector("form").addEventListener("submit", (e) => {
				e.preventDefault();
				if (tab.setResolution(resEditor.querySelector("input[name=target-w]").value, resEditor.querySelector("input[name=target-h]").value)) {
					assHold.area.classList.remove("res");
				}
			});
			
			tab.area.querySelector("div.tab-ass-script button.btn-add-event").addEventListener("click", () => {
				const sync = SmiEditor.getSyncTime("!"); // 가중치 없는 현재 싱크로 넣음
				assHold.assEditor.addEvents([ new AssEvent(sync, sync, "Default", "") ]);
			});
			tab.area.querySelector("div.tab-ass-script button.btn-split-hold").addEventListener("click", () => {
				const events = assHold.assEditor.toEvents();
				if (!events.length) {
					alert("스크립트가 없습니다.");
					return;
				}
				const styleList = [];
				const styleMap = {};
				events.forEach((event) => {
					let style = styleMap[event.Style];
					if (!style) {
						styleList.push(style = styleMap[event.Style] = { name: event.Style, events: [] });
					}
					style.events.push(event);
				});
				styleList.sort((a, b) => {
					return a.events.length - b.events.length;
				});
				
				const modal = document.getElementById("assSplitHoldSelector");
				modal.innerHTML = "";
				let el;
				styleList.forEach((style) => {
					modal.append(el = document.createElement("button"));
					el.innerText = (`${style.name} (${ style.events.length }개)`);
					eData(el, { tab: tab, style: style.name });
				});
				modal.append(el = document.createElement("button"));
				el.innerText = "취소";
				
				modal.showModal();
			});
			
			tab.autoTh = tab.area.querySelectorAll(".ass-tab-selector .th")[2];
			tab.autoThs = tab.area.querySelector(".automation-selector .ths");
			tab.aBodies = tab.area.querySelector(".automation-bodies");
			tab.autoThs.addEventListener("click", (e) => {
				let th = e.target.closest(".btn-close-tab");
				if (th) {
					confirm("삭제하시겠습니까?", () => {
						th = th.parentNode;
						const aBody = eData(th).body;
						if (th.nextSibling) {
							th.nextSibling.click();
						} else if (th.previousSibling) {
							th.previousSibling.click();
						}
						th.remove();
						aBody.remove();
						tab.autoTh.innerText = `Automation(${this.autoThs.children.length})`;
					});
					e.stopPropagation();
					return;
				}
				th = e.target.closest(".th");
				const selected = tab.autoThs.querySelector(".selected");
				if (selected) {
					if (selected == th) {
						return;
					}
					selected.classList.remove("selected");
					tab.aBodies.querySelector(".selected").classList.remove("selected");
				}
				th.classList.add("selected");
				const aBody = eData(th).body;
				aBody.classList.add("selected");
				const cm = eData(aBody).cm;
				cm.scrollTo(0, 0);
				setTimeout(() => {
					cm.refresh();
				}, 50);
			});
			tab.area.querySelector(".automation-selector .btn-new-automation").addEventListener("click", (e) => {
				this.addAutomation();
			});
			tab.aBodies.addEventListener("input", (e) => {
				const input = e.target.closest(".automation-target");
				if (input) {
					eData(input.parentNode.parentNode).th.querySelector("span").innerText = (input.value ? input.value : "-");
				}
			});
		}
		
		let frameSyncs = [];
		if (tab.assFile) {
			const events = tab.assFile.getEvents();
			
			const editAssFile = new AssFile(" "); // 공백이라도 안 넣으면 [Script Info] 자동 생성됨
			tab.assFile.parts.forEach((part) => {
				if (part.name == "Script Info") return;
				if (part.name == "Events") return;
				editAssFile.parts.push(part);
			});
			tab.area.querySelector(".tab-ass-appends textarea").value = editAssFile.toText();
			
			const info = tab.assFile.getInfo();
			if (info) {
				let playResX = info.get("PlayResX");
				let playResY = info.get("PlayResY");
				if (playResX && playResY) {
					tab.area.querySelector("div.tab-ass-appends input.inputPlayResX").value = playResX;
					tab.area.querySelector("div.tab-ass-appends input.inputPlayResY").value = playResY;
				} else {
					tab.area.querySelector("div.tab-ass-appends input.inputPlayResX").value = Subtitle.video.width;
					tab.area.querySelector("div.tab-ass-appends input.inputPlayResY").value = Subtitle.video.height;
				}
				
				let strFrameSyncs = info.get("FrameSyncs");
				if (strFrameSyncs) {
					frameSyncs = strFrameSyncs.split(",");
					if (isFinite(frameSyncs[0])) {
						for (let i = 0; i < frameSyncs.length; i++) {
							frameSyncs[i] = Number(frameSyncs[i]);
						}
					}
				}
			}
			assHold.assEditor.setEvents(events.body, frameSyncs, true);
			assHold.assEditor.update();
			
		} else {
			// ASS용 파일 아니어도 값은 채워둠
			tab.area.querySelector("div.tab-ass-appends input.inputPlayResX").value = Subtitle.video.width;
			tab.area.querySelector("div.tab-ass-appends input.inputPlayResY").value = Subtitle.video.height;
			tab.area.querySelector(".tab-ass-appends textarea").value = setting.newAssAppends;
		}
		
		if (holds[0].automations) {
			tab.setAutomations(holds[0].automations);
		}
		
		holds[0].frameSyncs = frameSyncs;
		tab.addHold(holds[0], true, true);
		for (let i = 1; i < holds.length; i++) {
			holds[i].frameSyncs = frameSyncs;
			tab.addHold(holds[i], false, false);
		}
	}
	tab.savedHolds = tab.holds.slice(0);
	
	tab.holdSelector.addEventListener("click", (e) => {
		let el;
		if (el = e.target.closest(".btn-hold-remove")) {
			const hold = eData(el.parentNode.parentNode).hold;
			confirm("홀드를 삭제하시겠습니까?", () => {
				const index = tab.holds.indexOf(hold);
				
				if (tab.holdIndex == index) {
					// 선택된 걸 삭제하는 경우 메인 홀드로 먼저 이동
					tab.selectHold(tab.holds[0]);
				} else if (tab.holdIndex > index) {
					// 선택된 게 삭제 대상보다 뒤에 있을 경우 번호 당김
					tab.holdIndex--;
				}
				
				if (!hold.styleArea.querySelector("select[name=followStyle]").value) {
					// 자체 스타일이면 홀드명 겹치는 게 남는지 확인
					let exist = false;
					for (let i = 0; i < tab.holds.length; i++) {
						if (tab.holds[i] == hold) continue;
						if (tab.holds[i].name == hold.name) {
							exist = true;
							break;
						}
					}
					if (!exist) {
						// 없으면 ASS 추가 스크립트에 홀드 스타일 넣기
						const style = SmiFile.toAssStyle(hold.style);
						style.Name = hold.name;
						
						const appendFile = new AssFile(tab.area.querySelector(".tab-ass-appends textarea").value);
						appendFile.getStyles().body.push(style);
						tab.area.querySelector(".tab-ass-appends textarea").value = appendFile.toText();
					}
				}
				
				tab.holds.splice(index, 1);
				hold.selector.remove();
				hold.area.remove();
				
				tab.holdEdited = true;
				tab.updateHoldSelector();
				tab.onChangeSaved();
				SmiEditor.Viewer.refresh();
			});
			return;
		}
		
		if (el = e.target.closest(".btn-hold-upper")) {
			const hold = eData(el.parentNode.parentNode).hold;
			if (hold.pos == -1) {
				hold.pos = 1;
			} else {
				hold.pos++;
			}
			tab.updateHoldSelector();
			hold.afterChangeSaved(hold.isSaved());
			SmiEditor.Viewer.refresh();
			return;
		}
		
		if (el = e.target.closest(".btn-hold-lower")) {
			const hold = eData(el.parentNode.parentNode).hold;
			if (hold.pos == 1) {
				hold.pos = -1;
			} else {
				hold.pos--;
			}
			tab.updateHoldSelector();
			hold.afterChangeSaved(hold.isSaved());
			SmiEditor.Viewer.refresh();
			return;
		}
		
		if (el = e.target.closest(".selector")) {
			tab.selectHold(eData(el).hold);
			return;
		}
	});
	tab.holdSelector.addEventListener("dblclick", (e) => {
		const el = e.target.closest(".hold-name");
		if (!el) return;
		
		e.stopPropagation();
		eData(el.parentNode).hold.rename();
		
	});
	
	eData(tab.holdResizer, { owner: tab });
	
	tab.area.addEventListener("click", (e) => {
		const el = e.target.closest(".btn-hold-style");
		if (!el) return;
		
		const hold = eData(el).hold;
		hold.area.classList.add("style");
	});
};
window.getCurrentTab = function() {
	return tabs.length ? tabs[tabIndex] : null;
}

Tab.prototype.setAutomations = function(list) {
	if (list && list.length) {
		const self = this;
		list.forEach((item) => {
			self.addAutomation(item);
		});
		this.autoThs.querySelector(".th").click();
	}
}
Tab.prototype.addAutomation = function(item) {
	const th = document.createElement("div");
	th.classList.add("th");
	th.innerHTML = '<span>-</span><button type="button" class="btn-close-tab">×</button>';
	const aBody = document.createElement("div");
	aBody.classList.add("automation-body");
	aBody.innerHTML = '<label>적용 대상 스타일: <input type="text" class="automation-target" /></label><div class="automation-script"></div>';
	eData(th, "body", aBody);
	eData(aBody, "th", th);
	
	const cm = CodeMirror(aBody.querySelector(".automation-script"), {
			dragDrop: false
		,	scrollPastEnd: true
		,	styleSelectedText: true
		,	configureMouse: (cm, repaet, event) => {
				return (event.altKey) ? { unit: "char", addNew: false } : { addNew: false };
			}
		,	styleActiveLine: true
		,	mode: "javascript"
		,	indentWithTabs: true
		,	indentUnit: 4
		,	tabSize: 4
	});
	cm.getWrapperElement().classList.add("hljs");
	cm.on("renderLine", (cm, line, el) => {
		const lineNo = cm.lineInfo(line).line;
		el.dataset.line = lineNo;
		const prs = el.children[0];
		
		{	// 줄바꿈 블록지정 여부 확인
			const cursor = [cm.getCursor("start"), cm.getCursor("end")];
			if (cursor[0].line <= lineNo && lineNo < cursor[1].line) {
				prs.classList.add("CodeMirror-selectedline");
			} else {
				prs.classList.remove("CodeMirror-selectedline");
			}
		}
		
		// hljs 클래스로 변환
		[...prs.querySelectorAll('span[class^="cm-"]')].forEach((span) => {
			[...span.classList].forEach((cls) => {
				if (cls.startsWith("cm-")) {
					if (cls == "cm-invalidchar") {
						// Zero-Width-Space 별도 표현
						if (span.getAttribute("cm-text") == "​") {
							span.classList.add("hljs-zw");
							span.innerText = "​";
						}
					} else if (cls == "cm-comment") {
						span.classList.add("hljs-js-comment");
					} else {
						span.classList.add("hljs-" + cls.substring(3));
					}
					span.classList.remove(cls);
				}
			});
		});
		
		// 줄바꿈 표시
		if (SmiEditor.showEnter) {
			el.append(SmiEditor.cmEnter.cloneNode(true));
		}
	});
	cm.on("scroll", () => {
		Tab.refreshScroll(aBody);
	});
	eData(aBody, "cm", cm);
	
	if (item) {
		th.querySelector("span").innerText = item.target;
		aBody.querySelector(".automation-target").value = item.target;
		cm.setValue(item.script);
	} else {
		cm.setValue(
				"/*\n"
			+	"적용 대상 스타일 중 \k/\kf가 들어있는 이벤트에 대해 스크립트를 실행합니다.\n"
			+	"\n"
			+	"forLine(origin, info) 함수는 해당 이벤트 대해 1회 실행되며\n"
			+	"origin에는 ASS 이벤트 원본값이 들어옵니다.\n"
			+	"origin.Start/End가 아닌 origin.start/end로 ms 단위 싱크값을 다룰 수 있습니다.\n"
			+	"\n"
			+	"forChar(origin, info, kStart, k, i) 함수는 k/kf로 구분한 각 조각에 대해 실행됩니다.\n"
			+	"\n"
			+	"info의 값은 다음과 같습니다.\n"
			+	"{	x: 문자열의 좌측 좌표\n"
			+	",	y: 문자열의 상단 좌표\n"
			+	",	ks: [k/kf로 구분한 조각에 대한 배열]\n"
			+	"};\n"
			+	"ks 배열에 들어가는 객체의 값은 다음과 같습니다.\n"
			+	"{	time: k/kf의 시간값(1/100초 단위)\n"
			+	",	text: 해당 조각의 문자열\n"
			+	",	top: 해당 조각의 info.y 기준 상대 좌표\n"
			+	",	left: 해당 조각의 info.x 기준 상대 좌표\n"
			+	",	width: 해당 조각의 좌우 폭\n"
			+	"}\n"
			+	"kStart는 origin.start에 앞선 시간값을 누적한, 현재 조각의 시간값입니다.\n"
			+	"i는 현재 조각의 번호이며, k는 info.ks[i]와 같습니다.\n"
			+	"\n"
			+	"new AssEvent(start, end, style, text) 형태로 이벤트를 생성할 수 있습니다.\n"
			+	"\n"
			+	"이곳에서 생성된 이벤트에는 Effect 값에 jmk가 붙으며, ASS 역반영 시 예외 처리됩니다.\n"
			+	"*/\n"
			+	"forLine = function(origin) {\n"
			+	"	events.push(origin);\n"
			+	"}\n"
			+	"forChar = function(origin, info, kStart, k, i) {\n"
			+	"	events.push(new AssEvent(kStart, origin.end, '스타일'\n"
			+	"		,	`{\\\\an2\\\\pos(${info.x + k.left + k.width/2},${info.y + style.Fontsize})}`\n"
			+	"		+	k.text\n"
			+	"	));\n"
			+	"}\n"
			+	"/*\n"
			+	"항상 같은 결과의 난수가 필요한 경우엔 자체 rand 함수를 쓸 수 있습니다.\n"
			+	"rand(index) / rand(index, max) / rand(index, min, max) 형태로 쓸 수 있으며\n"
			+	"min 이상 max 이하의 정수를 반환합니다.\n"
			+	"기본값은 min=0, max=100입니다.\n"
			+	"*/"
		);
	}
	cm.setCursor(0);
	cm.clearHistory();
	
	this.autoThs.append(th);
	this.aBodies.append(aBody);
	if (!item) {
		th.click();
	}
	this.autoTh.innerText = `Automation(${this.autoThs.children.length})`;
}
Tab.prototype.getAutomations = function() {
	const automations = [];
	[...this.aBodies.querySelectorAll(".automation-body")].forEach((item) => {
		automations.push({
				target: item.querySelector("input").value
			,	script: eData(item).cm.getValue()
		})
	});
	return automations;
}
Tab.refreshScroll = function(aBody) {
	// 스크롤바 일정 시간 표시
	const lastScroll = eData(aBody).lastScroll;
	const wrapper = eData(aBody).cm.getWrapperElement();
	if (!lastScroll) {
		wrapper.classList.add("scrolling");
	}
	const now = new Date().getTime();
	eData(aBody, "lastScroll", now);
	setTimeout(() => {
		if (eData(aBody).lastScroll != now) return;
		wrapper.classList.remove("scrolling");
		eData(aBody, "lastScroll", 0);
	}, SmiEditor.scrollShow * 1000);
}

// 선택된 홀드 스타일에 따른 ASS 태그 자동완성 기본값 설정
function refreshAutoCompleteForAss() {
	const hold = SmiEditor.selected;
	if (!hold || hold.assEditor) return;
	
	let playResX = hold.owner.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
	let playResY = hold.owner.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
	if (playResX && playResY && isFinite(playResX) && isFinite(playResY)) {
		playResX = Number(playResX);
		playResY = Number(playResY);
	} else {
		playResX = Subtitle.video.width;
		playResY = Subtitle.video.height;
	}
	
	const pos = { x: playResX / 2, y: playResY / 2 };
	const style = hold.style;
	switch (style.Alignment % 3) {
		case 1: {
			pos.x = style.MarginL;
			break;
		}
		case 2: {
			pos.x = (style.MarginR + playResX - style.MarginR) / 2;
			break;
		}
		case 0: {
			pos.x = playResX - style.MarginR;
			break;
		}
	}
	switch (Math.floor((style.Alignment - 1) / 3)) {
		case 2: {
			pos.y = style.MarginV;
			break;
		}
		case 0: {
			pos.y = playResY - style.MarginV;
			break;
		}
	}
	
	SmiEditor.autoComplete["\\"] = ['\\', [
			'\\c&HAAAAAA&'
		,	'\\1a&H3F&'
		,	'\\bord'
		,	'\\blur'
		,	'\\shad'
		,	`\\pos(${pos.x},${pos.y})`
		,	`\\move(${pos.x},${pos.y},${pos.x},${pos.y})`
		,	'\\fad(0,0)'
		,	'\\fadein'
		,	'\\fadeout'
		,	'\\fade(255,0,255,0,500,1000,1500)'
		,	`\\org(${pos.x},${pos.y})`
		,	'\\an'
		,	'\\fn'
		,	'\\fs'
		,	'\\fscx'
		,	'\\fscy'
		,	'\\fsp'
		,	'\\fax'
		,	'\\fay'
		,	'\\frx'
		,	'\\fry'
		,	'\\frz'
		,	'\\shift(0,0)'
		,	'\\zoom(110)'
		,	`\\zoom(${pos.x},${pos.y},110)`
		,	'\\alpha&H3F&'
		,	'\\clip(0,0,500,500)'
		,	'\\iclip(0,0,500,500)'
		,	'\\3c&HAAAAAA&'
		,	'\\3a&H3F&'
		,	'\\4c&HAAAAAA&'
		,	'\\4a&H3F&'
		,	'\\\\|[SMI]'
		,	'\\\\|[TEXT]'
	]];
}

Tab.prototype.addHold = function(info, isMain=false, asActive=true) {
	if (!info) {
		info = {
				name: "새 홀드"
			,	text: ""
			,	pos: 1
		}
	}
	const hold = new SmiEditor(info.text);
	this.holds.push(hold);
	this.holdSelector.append(hold.selector = document.createElement("div"));
	hold.selector.classList.add("selector");
	hold.selector.title = info.name;
	eData(hold.selector, { hold: hold });
	{	const holdName = document.createElement("div");
		holdName.classList.add("hold-name");
		const span = document.createElement("span");
		span.innerText = hold.name = hold.savedName = info.name;
		holdName.append(span);
		hold.selector.append(holdName);
	}
	
	hold.owner = this;
	hold.pos = hold.savedPos = info.pos;
	
	const style = hold.style = (info.style ? info.style : JSON.parse(JSON.stringify(Subtitle.DefaultStyle)));
	hold.savedStyle = SmiFile.toSaveStyle(style);
	hold.savedAss = hold.ass = info.ass;
	hold.tempSavedText = info.text;
	hold.updateTimeRange();
	
	if (isMain) {
		hold.area.classList.add("main");
		hold.selector.classList.add("main", "selected");
		const tab = this;
		hold.afterRender = function() {
			const match = /<sami( [^>]*)*>/gi.exec(hold.getValue());
			
			let withSmi = false;
			let withSrt = false;
			let withAss = false;
			
			if (match && match[1]) {
				const attrs = match[1].split(" ");
				attrs.forEach((attr) => {
					if (attr.toUpperCase() == "SRT") {
						withSrt = attr;
					} else if (attr.toUpperCase() == "SMI" || attr.toUpperCase() == "SAMI") {
						withSmi = attr;
					} else if (attr.toUpperCase() == "ASS" || attr.toUpperCase() == "SSA") {
						withAss = attr;
					}
				});
			}
			tab.withSmi = withSmi;
			tab.withSrt = withSrt;
			if (tab.withAss != withAss) {
				if (tab.withAss = withAss) {
					tab.area.classList.add("ass");
					tab.updateHoldSelector();
					tab.holds.forEach((hold) => {
						hold.style.withAss = true;
					});
				} else {
					tab.area.classList.remove("ass");
					tab.updateHoldSelector();
					tab.holds.forEach((hold) => {
						hold.style.withAss = false;
					});
				}
			}
		}
		
	} else {
		hold.area.style.display = "none";
		const btnArea = document.createElement("div");
		btnArea.classList.add("area-btn-hold");
		{	const btn = document.createElement("button");
			btn.type = "button";
			btn.classList.add("btn-hold-remove");
			btn.title = "삭제";
			btnArea.append(btn);
		}
		{	const btn = document.createElement("button");
			btn.type = "button";
			btn.classList.add("btn-hold-upper");
			btn.title = "위로(Ctrl+Alt+↑)";
			btnArea.append(btn);
		}
		{	const btn = document.createElement("button");
			btn.type = "button";
			btn.classList.add("btn-hold-lower");
			btn.title = "아래로(Ctrl+Alt+↓)";
			btnArea.append(btn);
		}
		hold.selector.append(btnArea);
		
		// 홀드 생성 직후에 숨기면 스크롤바 렌더링이 문제 생김
		// 최초 로딩 시 메인 홀드만 보이는 상태에서 사용상 문제는 없음
		//hold.area.style.display = "none";
	}
	{
		{	const btn = document.createElement("button");
			btn.type = "button";
			btn.classList.add("btn-hold-style");
			btn.title = "홀드 공통 스타일 설정";
			btn.innerText = "스타일";
			hold.area.append(btn);
			eData(btn, { hold: hold });
		}
		
		hold.area.append(hold.styleArea = document.createElement("div"));
		hold.styleArea.classList.add("hold-style-area");
		{
			const styleEditor = SmiEditor.stylePreset.cloneNode(true);
			hold.styleArea.append(styleEditor);
			
			const preview = hold.preview = styleEditor.querySelector(".hold-style-preview");
			const selectFollow = styleEditor.querySelector("select[name=followStyle]");
			
			styleEditor.addEventListener("input", (e) => {
				let input = e.target.closest("select[name=followStyle]");
				if (input) return;
				input = e.target.closest("input[name=output]");
				if (input) return;
				
				if (selectFollow.value) {
					// 자체 스타일로 자동 전환
					selectFollow.value = "";
					selectFollow.dispatchEvent(new Event("change", { bubbles: true }));
				}
				
				input = e.target.closest("input[type=text]");
				if (!input) input = e.target.closest("input[type=color]");
				if (input) {
					if (input.classList.contains("hold-style-preview-color")) {
						preview.style.background = input.value;
						return;
					}
					if (input.type == "color") {
						const value = input.value.toUpperCase();
						input.nextSibling.value = value;
						input.nextSibling.nextSibling.value = `&H${value.substring(5,7)}${value.substring(3,5)}${value.substring(1,3)}&`;
					} else if (input.classList.contains("color")) {
						const color = input.value.toUpperCase();
						if (color.startsWith("#") && color.length == 7) {
							if (isFinite("0x" + color.substring(1))) {
								input.nextSibling.value = `&H${color.substring(5,7)}${color.substring(3,5)}${color.substring(1,3)}&`;
								(input = input.previousSibling).value = color;
							} else {
								return;
							}
						} else {
							return;
						}
					} else if (input.classList.contains("bgr")) {
						const bgr = input.value.toUpperCase();
						if (bgr.startsWith("&H") && bgr.endsWith("&") && bgr.length == 9) {
							if (isFinite("0x" + bgr.substring(2, 8))) {
								const color = `#${bgr.substring(6,8)}${bgr.substring(4,6)}${bgr.substring(2,4)}`;
								input.previousSibling.previousSibling.value = input.previousSibling.value = color;
								input = input.previousSibling.previousSibling;
							} else {
								return;
							}
						} else {
							return;
						}
					}
					if (input.name) {
						hold.style[input.name] = input.value;
					}
					hold.refreshStyle();
					
					if (input.name == "PrimaryColour") {
						// 색상 태그는 미리보기 갱신
						if (SmiEditor.Viewer.window) {
							SmiEditor.Viewer.refresh();
						}
					}
					return;
				}
				let isRange = false;
				input = e.target.closest("input[type=number]");
				if (!input) {
					input = e.target.closest("input[type=range]");
					isRange = !!input;
				}
				if (input) {
					let value = input.value;
					if (isFinite(value)) {
						value = Number(value);
						if (input.name.startsWith("Margin")) {
							// Margin 값에는 소수점 비허용
							value = Math.round(value);
							refreshAutoCompleteForAss();
						}
					} else {
						value = 0;
					}
					if (isRange) {
						input.title = value;
					}
					hold.style[input.name] = value;
					hold.refreshStyle();
					return;
				}
			});
			styleEditor.addEventListener("change", (e) => {
				let input = e.target.closest("select[name=followStyle]");
				if (input) {
					hold.style.follow = input.value;
					const disabled = input.value != "";
					if (disabled) {
						const followStyle = (input.value == "main") ? hold.owner.holds[0].style : Subtitle.DefaultStyle;
						const smiArea = hold.area.querySelector("fieldset.hold-style-smi");
						smiArea.querySelector("input[name=PrimaryColour]").value = smiArea.querySelector("input.color").value = followStyle.PrimaryColour;
						smiArea.querySelector("input[name=Italic]"   ).checked = followStyle.Italic;
						smiArea.querySelector("input[name=Underline]").checked = followStyle.Underline;
						smiArea.querySelector("input[name=StrikeOut]").checked = followStyle.StrikeOut;
					}
					[...hold.area.querySelector("fieldset.hold-style-ass").querySelectorAll("input")].forEach((item) => {
						if (item.name == "output") return;
						item.disabled = disabled;
					});
					hold.afterChangeSaved(hold.isSaved());
					return;
				}
				
				input = e.target.closest("input[name=output]");
				if (input) {
					hold.style.output = input.value;
					return;
				}
				
				if (selectFollow.value) {
					// 자체 스타일로 자동 전환
					selectFollow.value = "";
					selectFollow.dispatchEvent(new Event("change", { bubbles: true }));
				}
				
				input = e.target.closest("input[type=checkbox]");
				if (input) {
					hold.style[input.name] = input.checked;
					hold.refreshStyle();
					if (SmiEditor.Viewer.window) {
						// 체크박스 중에 굵게는 ASS 전용이긴 하지만...
						SmiEditor.Viewer.refresh();
					}
					return;
				}
				input = e.target.closest("input[type=radio]");
				if (input) {
					hold.style[input.name] = input.value;
					hold.refreshStyle();
					refreshAutoCompleteForAss();
					return;
				}
			});
			styleEditor.addEventListener("keyup", (e) => {
				const pm = preview.querySelector(".hold-style-preview-main");
				const po = preview.querySelector(".hold-style-preview-outline");
				const ps = preview.querySelector(".hold-style-preview-shadow");
				po.innerText = ps.innerText = pm.innerText;
				if (pm.querySelector("div")) {
					pm.innerText = pm.innerText;
				}
			});
			styleEditor.addEventListener("click", (e) => {
				const btn = e.target.closest("button.hold-style-preview-toggle");
				if (btn) {
					if (preview.classList.contains("script")) {
						preview.classList.remove  ("script");
					} else {
						preview.classList.add     ("script");
					}
				}
			});
			const sampleText = preview.querySelector(".hold-style-preview-main").innerText;
			[preview.querySelector(".hold-style-preview-outline"), preview.querySelector(".hold-style-preview-shadow")].forEach((el) => {
				el.innerText = sampleText;
			});
			
			styleEditor.querySelector(".btn-close-popup").addEventListener("click", () => {
				hold.area.classList.remove("style");
				if (SmiEditor.Viewer.window) {
					SmiEditor.Viewer.refresh();
				}
			});
			
			hold.setStyle(style);
		}
	}
	
	this.holdArea.append(hold.area);
	this.updateHoldSelector();
	if (asActive) {
		this.selectHold(hold);
	}
	this.onChangeSaved();
	
	return hold;
}
SmiEditor.prototype.setStyle = function(style) {
	if (style.Fontname == Subtitle.DefaultStyle.Fontname) {
		style.Fontname = "";
	}
	this.style = style;
	const area = this.styleArea.querySelector(".hold-style");
	
	{ const input = area.querySelector("input[name=PrimaryColour]"); const value = (input.value = input.nextSibling.value = style.PrimaryColour).toUpperCase(); input.nextSibling.nextSibling.value = `&H${value.substring(5,7)}${value.substring(3,5)}${value.substring(1,3)}&` }
	area.querySelector("input[name=Italic]   ").checked = style.Italic;
	area.querySelector("input[name=Underline]").checked = style.Underline;
	area.querySelector("input[name=StrikeOut]").checked = style.StrikeOut;
	
	area.querySelector("input[name=Fontname]").value = style.Fontname;
	[...area.querySelectorAll("input[name=output]")].forEach((el) => { if (el.value == style.output) el.click(); });
	area.querySelector("select[name=followStyle]").value = style.follow;
	area.querySelector("input[name=Fontsize]").value = style.Fontsize;
	area.querySelector("input[name=Bold]    ").checked = style.Bold;
	{ const input = area.querySelector("input[name=SecondaryColour]"); const value = (input.value = input.nextSibling.value = style.SecondaryColour).toUpperCase(); input.nextSibling.nextSibling.value = `&H${value.substring(5,7)}${value.substring(3,5)}${value.substring(1,3)}&` }
	{ const input = area.querySelector("input[name=OutlineColour]"  ); const value = (input.value = input.nextSibling.value = style.OutlineColour  ).toUpperCase(); input.nextSibling.nextSibling.value = `&H${value.substring(5,7)}${value.substring(3,5)}${value.substring(1,3)}&` }
	{ const input = area.querySelector("input[name=BackColour]"     ); const value = (input.value = input.nextSibling.value = style.BackColour     ).toUpperCase(); input.nextSibling.nextSibling.value = `&H${value.substring(5,7)}${value.substring(3,5)}${value.substring(1,3)}&` }
	area.querySelector("input[name=PrimaryOpacity]  ").value = style.PrimaryOpacity  ;
	area.querySelector("input[name=PrimaryOpacity]  ").title = style.PrimaryOpacity  ;
	area.querySelector("input[name=SecondaryOpacity]").value = style.SecondaryOpacity;
	area.querySelector("input[name=SecondaryOpacity]").title = style.SecondaryOpacity;
	area.querySelector("input[name=OutlineOpacity]  ").value = style.OutlineOpacity  ;
	area.querySelector("input[name=OutlineOpacity]  ").title = style.OutlineOpacity  ;
	area.querySelector("input[name=BackOpacity]     ").value = style.BackOpacity     ;
	area.querySelector("input[name=BackOpacity]     ").title = style.BackOpacity     ;
	area.querySelector("input[name=ScaleX]     ").value   = style.ScaleX ;
	area.querySelector("input[name=ScaleY]     ").value   = style.ScaleY ;
	area.querySelector("input[name=Spacing]    ").value   = style.Spacing;
	area.querySelector("input[name=Angle]      ").value   = style.Angle  ;
	area.querySelector("input[name=BorderStyle]").checked = style.BorderStyle;
	area.querySelector("input[name=Outline]    ").value   = style.Outline;
	area.querySelector("input[name=Shadow]     ").value   = style.Shadow ;
	[...area.querySelectorAll("input[name=Alignment]")].forEach((el) => { if (el.value == style.Alignment) el.click(); });
	area.querySelector("input[name=MarginL]").value = style.MarginL;
	area.querySelector("input[name=MarginR]").value = style.MarginR;
	area.querySelector("input[name=MarginV]").value = style.MarginV;
	
	[...area.querySelector("fieldset.hold-style-ass").querySelectorAll("input")].forEach((input) => {
		if (input.name == "output") return;
		input.disabled = ((this.viewPos == 0 && style.follow == "setting") || style.follow != "");
	});
	
	this.refreshStyle();
}
SmiEditor.prototype.refreshStyle = function() {
	const style = this.style;
	if (style.Fontname == Subtitle.DefaultStyle.Fontname) {
		style.Fontname = "";
	}
	
	const css = {};
	css.fontFamily = style.Fontname ? (style.Fontname.startsWith("@") ? style.Fontname.substring(1) : style.Fontname) : Subtitle.DefaultStyle.Fontname;
	css.color = style.PrimaryColour + (256 + style.PrimaryOpacity).toString(16).substring(1);
	css.fontStyle = style.Italic ? "italic" : "";
	{	const deco = [];
		if (style.Underline) deco.push("underline");
		if (style.StrikeOut) deco.push("line-through");
		css.textDecoration = deco.join(" ");
	}
	css.fontSize = style.Fontsize + "px";
	css.fontWeight = style.Bold ? "bold" : "";
	
	css.transform = `scale(${ style.ScaleX / 200 },${ style.ScaleY / 200 })`;
	css.letterSpacing = (style.Fontsize * style.Spacing / 100) + "px";
	css.rotate = -style.Angle + "deg";
	
	{	const pm = this.preview.querySelector(".hold-style-preview-main");
		for (let name in css) {
			pm.style[name] = css[name];
		}
	}
	
	css["-webkit-text-stroke"] = (style.Outline * 3) + "px " + style.OutlineColour + (256 + style.OutlineOpacity).toString(16).substring(1);
	
	{	const po = this.preview.querySelector(".hold-style-preview-outline");
		for (let name in css) {
			po.style[name] = css[name];
		}
	}
	
	css.color = style.BackColour + (256 + style.BackOpacity).toString(16).substring(1);
	css["-webkit-text-stroke"] = (style.Outline * 3) + "px " + style.BackColour + (256 + style.BackOpacity).toString(16).substring(1);
	css.top = css.left = `calc(50% + ${ style.Shadow }px)`;
	
	{	const ps = this.preview.querySelector(".hold-style-preview-shadow");
		for (let name in css) {
			ps.style[name] = css[name];
		}
	}
	
	{	// ASS 스크립트 미리보기
		if (!this.assStyle) {
			this.assStyle = new AssPart("V4+ Styles", AssPart.StylesFormat);
			this.assStyle.body.push({});
		}
		const style = SmiFile.toAssStyle(this.style);
		style.Name = this.area.classList.contains("main") ? "Default" : this.name;
		this.assStyle.body[0] = style;
		this.preview.querySelector("textarea[name=script]").value = (this.assStyle.toText() + "\n"); // 블록지정 편의성을 위해 줄바꿈 추가
	}
	
	this.afterChangeSaved(this.isSaved());
}

SmiEditor.prototype._redo = SmiEditor.prototype.redo;
SmiEditor.prototype.redo = function(e) {
	if (this.area.classList.contains("style")
	 || this.area.classList.contains("ass")) {
		// 스타일/ASS 편집기에선 기본 동작
		return;
	}
	this._redo();
}
SmiEditor.prototype._undo = SmiEditor.prototype.undo;
SmiEditor.prototype.undo = function(e) {
	if (this.area.classList.contains("style")
	 || this.area.classList.contains("ass")) {
		// 스타일/ASS 편집기에선 기본 동작
		return;
	}
		this._undo();
}

SmiEditor.prototype._insertSync = SmiEditor.prototype.insertSync;
SmiEditor.prototype.insertSync = function(mode=0) {
	// 스타일 편집일 때 무시
	if (this.area.classList.contains("style")) return;
	
	// ASS 편집일 때 동작
	if (this.isAssHold || this.area.classList.contains("ass")) {
		// 선택된 객체 찾기
		const itemView = document.activeElement.closest(".item");
		if (!itemView) return;
		const item = eData(itemView).item;
		if (!item) return;
		
		// 가중치 없는 싱크
		const sync = SmiEditor.getSyncTime("!", true);
		
		if (mode == 0) {
			item.inputStart.value = sync;
		} else {
			item.inputEnd.value = sync;
		}
		item.update();
		
		return;
	}
	
	// 일반 SMI 동작
	this._insertSync(mode);
}
SmiEditor.prototype._reSync = SmiEditor.prototype.reSync;
SmiEditor.prototype.reSync = function(sync, limitRange=false) {
	// 스타일 편집일 때 무시
	if (this.area.classList.contains("style")) return;
	
	if (this.isAssHold) {
		alert("ASS 에디터에선 사용하실 수 없습니다.");
		return;
	}
	
	// 일반 SMI 동작
	if (!sync) {
		sync = SmiEditor.getSyncTime();
	}
	const originSync = this._reSync(sync, limitRange);
	if (!originSync) return;
}
SmiEditor.prototype._toggleSyncType = SmiEditor.prototype.toggleSyncType;
SmiEditor.prototype.toggleSyncType = function() {
	// 스타일 편집일 때 무시
	if (this.area.classList.contains("style")) return;
	// SMI 에디터 동작
	this._toggleSyncType();
}
SmiEditor.prototype._moveToSync = SmiEditor.prototype.moveToSync;
SmiEditor.prototype.moveToSync = function(add=0) {
	// 스타일 편집일 때 무시
	if (this.area.classList.contains("style")) return;
	
	// ASS 편집일 때 동작
	if (this.isAssHold) {
		// 선택된 객체 찾기
		const itemView = document.activeElement.closest(".item");
		if (!itemView) return;
		const item = eData(itemView).item;
		if (!item) return;
		
		SmiEditor.PlayerAPI.play();
		SmiEditor.PlayerAPI.moveTo(Number(item.inputStart.value) + add);
		
		return;
	}
	
	// SMI 에디터 동작
	this._moveToSync(add);
}
SmiEditor.prototype._getText = SmiEditor.prototype.getText;
SmiEditor.prototype.getText = function(forced) {
	if (!forced) {
		if (this.area.classList.contains("style")
		 || this.area.classList.contains("ass")) {
			alert("SMI 에디터 모드가 아닙니다.");
			throw new Error("SMI 에디터 모드 아님");
			return;
		}
	}
	return this._getText();
}
SmiEditor.prototype._setText = SmiEditor.prototype.setText;
SmiEditor.prototype.setText = function(text, selection) {
	if (this.area.classList.contains("style")
	 || this.area.classList.contains("ass")) {
		alert("SMI 에디터 모드가 아닙니다.");
		return;
	}
	this._setText(text, selection);
}
SmiEditor.prototype._getLine = SmiEditor.prototype.getLine;
SmiEditor.prototype.getLine = function() {
	if (this.area.classList.contains("style")
	 || this.area.classList.contains("ass")) {
		alert("SMI 에디터 모드가 아닙니다.");
		throw new Error("SMI 에디터 모드 아님");
		return;
	}
	return this._getLine();
}
SmiEditor.prototype._setLine = SmiEditor.prototype.setLine;
SmiEditor.prototype.setLine = function(text, selection) {
	if (this.area.classList.contains("style")
	 || this.area.classList.contains("ass")) {
		alert("SMI 에디터 모드가 아닙니다.");
		return;
	}
	this._setLine(text, selection);
}
SmiEditor.prototype._inputText = SmiEditor.prototype.inputText;
SmiEditor.prototype.inputText = function(text, standCursor) {
	if (this.area.classList.contains("ass")) {
		alert("SMI 에디터 모드가 아닙니다.");
		return;
	}
	if (typeof text != "string") return;
	if (this.area.classList.contains("style")) {
		if (text.length == 7 && text.startsWith("#")) {
			// 홀드 스타일 편집기 색상코드 입력일 때
			let input = document.activeElement;
			if (input.classList.contains("color")) {
				input = input.previousSibling;
			} else if (input.classList.contains("bgr")) {
				input = input.previousSibling.previousSibling;
			}
			if (input.name && input.name.endsWith("Colour")) {
				this.style[input.name] = text;
				input.value = input.nextSibling.value = text;
				input.nextSibling.nextSibling.value = `&H${text.substring(5,7)}${text.substring(3,5)}${text.substring(1,3)}&`;
				this.refreshStyle();
			}
		} else {
			alert("올바른 색상코드가 아닙니다.");
			return;
		}
	} else {
		this._inputText(text, standCursor);
	}
}
SmiEditor.prototype._tagging = SmiEditor.prototype.tagging;
SmiEditor.prototype.tagging = function(input, standCursor) {
	if (this.area.classList.contains("style")
	 || this.area.classList.contains("ass")) {
		alert("SMI 에디터 모드가 아닙니다.");
		return;
	}
	this._tagging(input, standCursor);
}

Tab.prototype.updateHoldSelector = function() {
	if (!this.withAss && this.holds.length <= 1) {
		this.area.classList.remove("with-hold");
		this.lastHoldAreaTop = this.holdArea.style.top;
		this.holdArea.style.top = '';
		refreshPaddingBottom();
		return;
	}
	this.area.classList.add("with-hold");
	if (this.lastHoldAreaTop) {
		this.holdArea.style.top = this.lastHoldAreaTop;
	}
	refreshPaddingBottom();
	
	let BEGIN = 1;
	let END = -1;
	
	const timers = []; // 각 홀드의 시작/종료 시간을 정렬한 객체
	this.holds.forEach((hold, i) => {
		if (i > 0) {
			hold.selector.querySelector(".hold-name span").innerText = (`${i}.${hold.name}`);
		}
		timers.push({ time: hold.start, holds: [{ index: i, type: BEGIN }] });
		timers.push({ time: hold.end  , holds: [{ index: i, type: END   }] });
	});
	timers[0].time = timers[0].rate = 0; // 메인 홀드는 시작 시간 0으로 출력
	timers.sort((a, b) => {
		if (a.time < b.time)
			return -1;
		if (a.time > b.time)
			return 1;
		return 0;
	});
	
	for (let i = 0; i < timers.length - 1; i++) {
		if (timers[i].time == timers[i+1].time) {
			timers[i].holds.push(timers[i+1].holds[0]);
			timers.splice(i + 1, 1);
			i--;
		}
	}
	
	let add = 0; // 홀드 시작/종료 위치 개수에 대한 추가 보정값
	{	const begins = []; // 각 홀드의 시작 위치를 기록한 객체
		timers.forEach((timer, i) => {
			timer.holds.forEach((selector) => {
				if (selector.type == END) {
					// 홀드 종료 위치가 시작 위치와 4칸 이상 떨어져야 함
					const min = begins[selector.index] + 4;
					if (i + add < min) {
						// 4칸 안 될 경우 보정값에 추가
						add = min - i;
					}
				}
			});
			timer.rate = i + add;
			
			timer.holds.forEach((selector) => {
				if (selector.type == BEGIN) {
					// 현재 위치에서 시작하는 홀드 위치 기억
					begins[selector.index] = timer.rate;
				}
			});
		});
	}
	
	const posStatus = {};
	let maxViewPos = 0;
	let minViewPos = 0;
	timers.forEach((timer) => {
		// 종료된 홀드를 먼저 빼주지 않으면 과잉 보정 발생
		timer.holds.sort((a, b) => {
			if (a.type < b.type)
				return -1;
			if (a.type > b.type)
				return 1;
			return 0;
		});
		
		const rate = (timer.rate / (timers.length + add - 1) * 100);
		timer.holds.forEach((selector) => {
			const hold = this.holds[selector.index];
			if (selector.type == BEGIN) {
				// 홀드 시작
				hold.selector.style.left = `${rate}%`;
				
				// 홀드끼리 영역 겹칠 경우 보완 필요
				let pos = hold.pos;
				if (pos > 0) {
					while (posStatus[pos] && posStatus[pos].length) {
						posStatus[pos++].push(hold);
					}
				} else {
					while (posStatus[pos] && posStatus[pos].length) {
						posStatus[pos--].push(hold);
					}
				}
				posStatus[pos] = [hold];
				hold.viewPos = pos;
				maxViewPos = Math.max(pos, maxViewPos);
				minViewPos = Math.min(pos, minViewPos);
				
			} else {
				// 홀드 끝
				hold.selector.style.right = `${ 100 - rate }%`;
				
				// 홀드 위치 사용 중 해제
				for (let pos in posStatus) {
					const posHolds = posStatus[pos];
					const index = posHolds.indexOf(hold);
					if (index >= 0) {
						posHolds.splice(index, 1);
					}
				}
			}
		});
	});
	this.holds.forEach((hold, i) => {
		if (i == 0) return;
		
		const pos = hold.viewPos;
		const maxCount = Math.max(maxViewPos, -minViewPos);
		
		// 기본 높이에 대한 top
		let top = setting.size * 24 - 1;
		if (pos > 0) {
			for (let k = 0; k < pos; k++) {
				top /= 2;
			}
		} else if (hold.pos < 0) {
			for (let k = 0; k < -pos; k++) {
				top /= 2;
			}
			top = 48 - top;
		}
		
		// 크기 조절한 경우에 대한 추가 top
		const t = (maxCount - pos) / (maxCount * 2);
		hold.selector.style.top = `calc(${t * 100}% + ${setting.size * 16}px + ${top}px - ${(setting.size * 80 - 2) * t}px)`;
	});
}
Tab.prototype.selectHold = function(hold) {
	// 단축키 홀드 전환 시, 입력기를 우선 해제해야 함
	const selectedHold = this.holds[this.holdIndex];
	if (selectedHold && selectedHold.cm) {
		selectedHold.cm.getInputField().blur();
	}
	
	setTimeout(() => {
		let index = hold;
		if (isFinite(hold)) {
			if (this.withAss && hold < 0) {
				hold = this.assHold;
			} else if (!(hold = this.holds[hold])) {
				return;
			}
		} else {
			index = this.holds.indexOf(hold);
		}
		SmiEditor.selected = hold;
		refreshAutoCompleteForAss();
		
		[...this.holdSelector.querySelectorAll(".selected")].forEach((el) => { el.classList.remove("selected"); });
		[...this.holdArea.getElementsByClassName("hold")].forEach((el) => { el.style.display = "none"; });
		hold.selector.classList.add("selected");
		hold.area.style.display = "block";
		hold.refresh();
		if ((this.holdIndex = index) != 0) {
			this.lastHold = this.holdIndex;
		}
		SmiEditor.Viewer.refresh();
	}, 1);
}
Tab.prototype.selectLastHold = function() {
	if (this.holds.length == 0) {
		return;
	}
	if (this.holdIndex != 0) {
		this.selectHold(0);
		return;
	}
	if (this.lastHold < 0) {
		this.selectHold(-1);
		return;
	}
	if (this.lastHold && this.holds[this.lastHold]) {
		this.selectHold(this.lastHold);
	} else {
		this.selectHold(1);
	}
}
Tab.prototype.replaceBeforeSave = function() {
	const funcSince = log("replaceBeforeSave start");
	
	this.holds.forEach((hold) => {
		let text = hold.getValue();
		let changed = false;
		
		// 커서 기준 3개로 나눠서 치환
		let cursor = hold.getCursor();
		text = [text.substring(0, cursor[0]), text.substring(cursor[0], cursor[1]), text.substring(cursor[1])];
		setting.replace.forEach((item) => {
			if (item.use) {
				if (text[0].indexOf(item.from) >= 0) { text[0] = text[0].replaceAll(item.from, item.to); changed = true; }
				if (text[1].indexOf(item.from) >= 0) { text[1] = text[1].replaceAll(item.from, item.to); changed = true; }
				if (text[2].indexOf(item.from) >= 0) { text[2] = text[2].replaceAll(item.from, item.to); changed = true; }
			}
		});
		cursor = [text[0].length, text[0].length + text[1].length];
		
		if (text[0].length > 0 && text[1].length > 0) {
			// 시작 커서 전후 치환
			text = [text[0] + text[1], text[2]];
			setting.replace.forEach((item) => {
				if (item.use) {
					const index = text[0].indexOf(item.from);
					if (index >= 0) {
						text[0] = text[0].replaceAll(item.from, item.to);
						cursor[0] = index + item.to.length;
						cursor[1] += item.to.length - item.from.length;
						changed = true;
					}
				}
			});
		} else {
			text = [text[0] + text[1], text[2]];
		}
		
		// 종료 커서 전후 치환
		if (text[1].length > 0) {
			text = text[0] + text[1];
			setting.replace.forEach((item) => {
				if (item.use) {
					const index = text.indexOf(item.from);
					if (index >= 0) {
						text = text.replaceAll(item.from, item.to);
						cursor[1] = index;
						changed = true;
					}
				}
			});
		} else {
			text = text[0];
		}
		
		// 바뀐 게 있으면 적용
		if (changed) {
			hold.setText(text, cursor);
		}
	});
	
	log("replaceBeforeSave end", funcSince);
}
Tab.prototype.getAdditionalToAss = function(forSave=false) {
	const funcSince = log("getAdditionalToAss start");
	
	const assFile = new AssFile(" "); // 기본 part 없이 생성
	
	let videoPath = Subtitle.video.path;
	if (videoPath && this.path) {
		// 상대경로로 바꿔줌
		videoPath = videoPath.replaceAll("/", "\\").split("\\");
		let smiPath = this.path.replaceAll("/", "\\").split("\\");
		let i = 0;
		for (; i < videoPath.length && smiPath.length; i++) {
			if (videoPath[i] != smiPath[i]) {
				break;
			}
		}
		videoPath = videoPath.slice(i).join("\\");
		for (; i < smiPath.length - 1; i++) {
			videoPath = "..\\" + videoPath;
		}
	}
	
	// 프로젝트 파일 저장용일 경우 [Script Info] 생성
	const info = forSave ? assFile.getInfo(true) : null;
	
	let appends = this.area.querySelector(".tab-ass-appends textarea").value;
	if (appends.trim().length) {
		const appendFile = new AssFile(appends);
		appendFile.parts.forEach((appendPart) => {
			if (appendPart.name == "Script Info") return;
			if (appendPart.name == "Events") return;
			if (appendPart.name == "V4+ Styles") {
				const part = assFile.getStyles();
				appendPart.body.forEach((appendStyle) => {
					let style = null;
					for (let k = 0; k < part.body.length; k++) {
						if (part.body[k].Name == appendStyle.Name) {
							style = part.body[k];
							break;
						}
					}
					if (style) {
						// 이미 있는 스타일이면 건너뜀
						// 홀드 스타일은 중복 처리 완료 후에 넘어옴
					} else {
						part.body.push(appendStyle);
					}
				});
			} else {
				if (appendPart.name == "Aegisub Project Garbage") {
					if (!Subtitle.video.path?.endsWith(appendPart.get("Video File"))) {
						// 현재 열려있는 동영상 기준이 아닐 경우 불필요한 정보이므로 제외
						return;
					}
				}
				const part = assFile.getPart(appendPart.name);
				if (part) {
					part.body.push(...appendPart.body);
				} else {
					assFile.parts.push(appendPart);
				}
			}
		});
	}
	if (forSave) {
		this.area.querySelector(".tab-ass-appends textarea").value = assFile.toText();
	}
	
	let events = this.assHold.assEditor.toEvents();
	assFile.getEvents().body = events;
	
	log("getAdditionalToAss end", funcSince);
	
	if (forSave) {
		// [Script Info] 내용 채우기
		if (videoPath) {
			info.set("VideoInfo", videoPath);
		}
		// 동영상 싱크 정보
		let playResX = this.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
		let playResY = this.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
		if (playResX && playResY && isFinite(playResX) && isFinite(playResY)) {
			info.set("PlayResX", playResX);
			info.set("PlayResY", playResY);
		}
		// 화면 싱크 정보
		const syncs = this.assHold.assEditor.getFrameSyncs();
		if (syncs.length) {
			const frameSyncs = [];
			// 정렬
			syncs.sort((a, b) =>  {
				if (a < b) return -1;
				if (a > b) return 1;
				return 0;
			});
			// 중복 제외 후 출력
			let last = null;
			syncs.forEach((sync) => {
				if (last == sync) return;
				frameSyncs.push(last = sync);
			});
			info.set("FrameSyncs", frameSyncs.join(","));
		}
		
		assFile.getEvents().format = AssEditor.FormatToSave;
		
		const assText = assFile.toText();
		if (assText) {
			return `\n<!-- ASS\n${ assText }\n-->`;
		} else {
			return "";
		}
		
	} else {
		return assFile;
	}
}
Tab.prototype.getSaveText = function(withNormalize=true, withCombine=true, withComment=1, withFs=false, withKfs=false) {
	this.holds.forEach((hold) => {
		hold.text = hold.getValue();
	});
	let fs = [];
	let additional = "";
	if ((withComment > 0) && this.withAss) {
		additional += this.getAdditionalToAss(true); // ASS 추가 내용 footer에 넣어주기
	}
	return SmiFile.holdsToText(this.holds, withNormalize, withCombine, withComment, additional, withFs, withKfs, this.assHold, this.getAutomations());
}
Tab.prototype.onChangeSaved = function(hold) {
	if (this.isSaved()) {
		this.area.classList.remove("tmp-saved");
		this.area.classList.remove("not-saved");
		this.holds.forEach((hold) => {
			hold.selector.classList.remove("not-saved");
		});
		this.assHold.selector.classList.remove("not-saved");
	} else {
		this.area.classList.remove("tmp-saved");
		this.area.classList.add   ("not-saved");
	}
	
	if (hold) {
		// 홀드 수정에 따른 갱신
		hold.updateTimeRange();
		this.updateHoldSelector();
	}
}
Tab.prototype.isSaved = function() {
	if (this.savedHolds && (this.savedHolds.length != this.holds.length)) {
		return false;
	}
	
	for (let i = 0; i < this.holds.length; i++) {
		if (!this.holds[i].isSaved()) {
			return false;
		}
	}
	return this.assHold.assEditor.isSaved;
}

Tab.prototype.toAss = async function(orderByEndSync=false) {
	let playResX = this.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
	let playResY = this.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
	if (playResX && playResY && isFinite(playResX) && isFinite(playResY)) {
		// 기존에 가지고 있던 해상도 값이 있을 때
		playResX = Number(playResX);
		playResY = Number(playResY);
	} else {
		// 없었으면 현재 열려있는 동영상 정보에서 가져옴
		this.area.querySelector("div.tab-ass-appends input.inputPlayResX").value = playResX = Subtitle.video.width;
		this.area.querySelector("div.tab-ass-appends input.inputPlayResY").value = playResY = Subtitle.video.height;
	}
	
	const appendParts = [];
	const append = this.getAdditionalToAss();
	append.parts.forEach((part) => {
		switch (part.name) {
			case "Script Info":
			case "V4+ Styles":
			case "Events":
				break;
			default: {
				appendParts.push(part);
			}
		}
	});
	this.holds.forEach((hold) => {
		hold.smiFile = new SmiFile(hold.getValue());
	});
	const assFile = SmiFile.holdsToAss(this.holds, appendParts, append.getStyles().body, append.getEvents().body, playResX, playResY, orderByEndSync);
	assFile.gradation();
	const automations = this.getAutomations();
	for (const automation of automations) {
		await assFile.automation(automation.target, automation.script, automation.withOrigin);
	}
	return assFile;
}
// 동영상 해상도 변경에 따른 ASS 좌표 조정
// 해상도 배율은 무시, 레터박스만 고려
Tab.prototype.setResolution = function(x, y) {
	if (!isFinite(x) || !isFinite(y)) {
		alert("잘못된 값입니다.");
		return true;
	}
	const inputPlayResX = this.area.querySelector("div.tab-ass-appends input.inputPlayResX");
	const inputPlayResY = this.area.querySelector("div.tab-ass-appends input.inputPlayResY");
	let playResX = inputPlayResX.value;
	let playResY = inputPlayResY.value;
	if (!playResX || !playResY || !isFinite(playResX) || !isFinite(playResY)) {
		// 원래 정상적인 해상도 값이 없었을 때 - UI 자체가 안 열리는 게 맞음
		alert("적용할 수 없습니다.");
		return true;
	}
	playResX = Number(playResX);
	playResY = Number(playResY);
	
	if (playResX == x && playResY == y) {
		alert("해상도가 그대로입니다.");
		return false;
	}
	
	const moveX = ((inputPlayResX.value = x) - playResX) / 2;
	const moveY = ((inputPlayResY.value = y) - playResY) / 2;
	
	this.holds.forEach((hold) => {
		// 홀드 스타일 여백 변경
		hold.style.MarginL += moveX;
		hold.style.MarginR += moveX;
		hold.style.MarginV += moveY;
		
		const area = hold.styleArea.querySelector(".hold-style");
		area.querySelector("input[name=MarginL]").value = hold.style.MarginL;
		area.querySelector("input[name=MarginR]").value = hold.style.MarginR;
		area.querySelector("input[name=MarginV]").value = hold.style.MarginV;
		
		// 홀드 내용물 좌표 이동
		hold.moveAssPos(moveX, moveY);
	});
	
	{	// ASS 추가 스크립트
		// 스타일 여백 변경
		const taAppends = this.assHold.area.querySelector(".tab-ass-appends textarea");
		const appends = taAppends.value;
		if (appends.trim().length) {
			const appendFile = new AssFile(appends);
			appendFile.parts.forEach((appendPart) => {
				if (appendPart.name == "Script Info") return;
				if (appendPart.name == "Events") return;
				if (appendPart.name == "V4+ Styles") {
					appendPart.body.forEach((style) => {
						if (style.Name == "p") return; // 의도적으로 \p1 태그 전용으로 만든 스타일
						style.MarginL += moveX;
						style.MarginR += moveX;
						style.MarginV += moveY;
					});
				}
			});
			taAppends.value = appendFile.toText();
		}
		// 좌표 이동
		this.assHold.moveAssPos(moveX, moveY);
	}
	return true;
}
SmiEditor.prototype.moveAssPos = function(x, y) {
	if (this.isAssHold) {
		this.assEditor.syncs.forEach((sync) => {
			sync.inputText.value = SmiEditor.moveAssPos(sync.inputText.value, x, y);
			sync.update();
		});
	} else {
		this.setText(SmiEditor.moveAssPos(this.getValue(), x, y));
	}
}
SmiEditor.moveAssPos = function(text, x=0, y=0) {
	if (!x && !y) return;
	
	// ASS 태그 문법 영역만 걸러내는 과정은 생략하고 그냥 전체에 진행함
	const lines = text.split("\n");
	const assLines = [];
	lines.forEach((line) => {
		if (assLines.length && line.startsWith(" ")) {
			assLines[assLines.length - 1] += "\n" + line;
		} else {
			assLines.push(line);
		}
	});
	
	assLines.forEach((line, l) => {
		let withP1 = false;
		let withPos = false;
		
		const parts = line.split('{');
		parts.forEach((part, i) => {
			if (i == 0) return;
			
			// ASS 태그 안의 \pos, \org, \move, \clip, \iclip, \sclip, \siclip 좌표 변환
			part = part.split('}');
			
			const tags = part[0].split('\\');
			tags.forEach((tag, j) => {
				// \p1 태그는 괄호가 없기 때문에 먼저 확인해야 함
				if (tag.startsWith("p1")) {
					withP1 = true;
				}
				const tagEnd = tag.indexOf(')');
				if (tagEnd < 0) return;
				
				let tagName = null;
				if (tag.startsWith("pos(")) {
					tagName = "pos(";
					withPos = true;
				} else if (tag.startsWith("org(")) {
					tagName = "org(";
				} else if (tag.startsWith("move(")) {
					tagName = "move(";
					withPos = true;
				} else if (tag.startsWith("clip(")) {
					tagName = "clip(";
				} else if (tag.startsWith("iclip(")) {
					tagName = "iclip(";
				} else if (tag.startsWith("sclip(")) {
					tagName = "sclip(";
				} else if (tag.startsWith("siclip(")) {
					tagName = "siclip(";
				} else if (tag.startsWith("dpos(")) {
					tagName = "dpos(";
					withPos = true;
				} else if (tag.startsWith("dmove(")) {
					tagName = "dmove(";
					withPos = true;
				} else if (tag.startsWith("zoom(")) {
					tagName = "zoom(";
				}
				if (!tagName) return;
				
				if (tag.startsWith("clip(m ")
				 || tag.startsWith("iclip(m ")
				 || tag.startsWith("sclip(m ")
				 || tag.startsWith("siclip(m ")
				) { // m으로 시작하는 다각형 좌표
					const ps = [];
					tag.substring(tagName.length, tagEnd).split(" ").forEach((v) => {
						if (isFinite(v)) {
							ps.push(Number(v));
						}
					});
					if (ps.length < 6) return; // 좌표가 3개 미만이면 다각형이 그려지지 않음
					ps.forEach((p, k) => {
						ps[k] = Number(p) + (k % 2 == 0 ? x : y); // 0,2번째는 x / 1,3번째는 y
					});
					tags[j] = tagName + "m " + [ps[0], ps[1], "l"].concat(ps.slice(2)).join(" ") + ")";
				} else if (tag.startsWith("zoom(")) {
					const values = tag.substring(tagName.length, tagEnd).split(",");
					if (values.length >= 3) {
						// \zoom(x,y,ratio) 문법일 때 동작
						values[0] = Number(values[0]) + x;
						values[1] = Number(values[1]) + y;
					}
					tags[j] = tagName + values.join(",") + ")";
				} else { // (x,y) or (x1,y1,x2,y2)
					const ps = tag.substring(tagName.length, tagEnd).split(",");
					ps.forEach((p, k) => {
						if (k >= 4) return; // 4개 넘어가면 move의 좌표가 아닌 시간값
						
						// 숫자가 아닌 수식을 넣은 경우 고려
						let v = 0;
						let append = "";
						if (isFinite(p)) {
							v = Number(p);
						} else {
							for (let l = 0; l < p.length; l++) {
								if (isFinite(p[l])) {
									v = v * 10 + Number(p[l]);
								} else {
									append = p.substring(l);
									break;
								}
							}
						}
						
						ps[k] = (v + (k%2==0 ? x : y)) + append; // 0,2번째는 x / 1,3번째는 y
					});
					tags[j] = tagName + ps.join(",") + ")";
				}
			});
			part[0] = tags.join('\\');
			
			parts[i] = part.join('}');
		});
		// 별도 좌표 지정 없는 단독 \p1 좌표 변환
		if (withP1 && !withPos) {
			parts.forEach((part, i) => {
				if (i == 0) return;
				part = part.split('}');
				if (part[1].startsWith("m ")) {
					const values = part[1].split(" ");
					let isX = true;
					values.forEach((value, j) => {
						if (isFinite(value)) {
							values[j] = Number(value) + (isX ? x : y);
							isX = !isX;
						}
					});
					part[1] = values.join(" ");
				}
				parts[i] = part.join('}');
			});
		}
		assLines[l] = parts.join('{');
	});
	return assLines.join("\n");
}

Tab.prototype.setSpeed = function(fromFps=24, toFps=23.976) {
	this.holds.forEach((hold) => {
		const smiFile = new SmiFile(hold.getValue());
		smiFile.body.forEach((sync) => {
			sync.start = Math.round(sync.start * fromFps / toFps);
		});
		hold.setText(smiFile.toText());
	});
	
	this.assHold.assEditor.syncs.forEach((sync) => {
		sync.inputStart.value = Math.round(Number(sync.inputStart.value) * fromFps / toFps);
		sync.inputEnd  .value = Math.round(Number(sync.inputEnd  .value) * fromFps / toFps);
		sync.update();
	});
}

SmiEditor.prototype.isSaved = function() {
	if (this.isAssHold) {
		return this.assEditor.isSaved;
	} else {
		if (this.style.Fontname == Subtitle.DefaultStyle.Fontname) {
			this.style.Fontname = "";
		}
		return (this.savedName  == this.name )
			&& (this.savedPos   == this.pos  )
			&& (this.style.follow || (this.savedStyle == SmiFile.toSaveStyle(this.style)))
			&& (this.saved == this.getValue());
	}
};
SmiEditor.prototype.onChangeSaved = function(saved) {
	// 홀드 저장 여부 표시
	if (this.selector) {
		if (saved) {
			this.selector.classList.remove("not-saved");
		} else {
			this.selector.classList.add   ("not-saved");
		}
	}
	
	// 수정될 수 있는 건 열려있는 탭이므로
	if (!tabs.length) return;
	const currentTab = tabs[tabIndex];
	if (!currentTab) return;
	currentTab.onChangeSaved(this);
};
SmiEditor.prototype.rename = function() {
	if (this == this.owner.holds[0]) {
		// 메인 홀드는 이름 변경 X
		return;
	}
	if (this == this.owner.assHold) {
		// ASS 추가 스크립트 이름 변경 X
		return;
	}
	const hold = this;
	prompt("홀드 이름 변경", (input) => {
		if (!input) {
			alert("잘못된 입력입니다.");
			return;
		}
		if (input.indexOf("|") >= 0 || input.indexOf(",") >= 0) {
			alert("구분자는 입력할 수 없습니다.");
			return;
		}
		if (isFinite(input)) {
			alert("숫자만 입력할 순 없습니다.");
			return;
		}
		if (input == "메인"
		 || input == "Default"
		) {
			alert("예약어입니다.");
			return;
		}
		for (let i = 0; i < this.owner.holds.length; i++) {
			const aHold = this.owner.holds[i];
			if (this == aHold) continue;
			if (input == aHold.name) {
				const hStyle = JSON.stringify(hold.style);
				const aStyle = JSON.stringify(aHold.style);
				if (hStyle != aStyle) {
					confirm("같은 이름의 홀드와 스타일이 다릅니다.\n스타일을 통일할까요?", () => {
						hold.setStyle(JSON.parse(aStyle));
					});
				}
				break;
			}
		}
		hold.selector.querySelector(".hold-name > span").innerText = (hold.owner.holds.indexOf(hold) + "." + (hold.name = input));
		hold.selector.title = hold.name;
		hold.afterChangeSaved(hold.isSaved());
	}, hold.name);
}
SmiEditor.selectTab = function(index=-1) {
	const tabSelector = document.getElementById("tabSelector");
	if (index < 0) { // 다음 탭 선택
		const selectedTab = eData(tabSelector.querySelector(".selected")).tab;
		if (selectedTab) {
			index = (tabs.indexOf(selectedTab) + 1) % tabs.length;
		} else {
			// 마지막 탭이었을 경우 첫 번째 탭 선택
			index = 0;
		}
	}
	
	const currentTab = tabs[tabIndex = index];
	[...tabSelector.querySelectorAll(".selected")].forEach((el) => { el.classList.remove("selected"); });
	[...document.querySelectorAll("#editor > .tab")].forEach((el) => { el.style.display = "none"; });
	currentTab.th.classList.add("selected");
	currentTab.area.style.display = "block";
	if (_for_video_) { // 동영상 파일명으로 자막 파일을 연 경우 동영상 열기 불필요
		_for_video_ = false;
		binder.setPath(currentTab.path);
	} else if (currentTab.path && currentTab.path.length > 4 && binder) {
		binder.setPathAndCheckLoadVideoFile(currentTab.path);
	} else {
		binder.setPath("");
	}
	SmiEditor.Viewer.refresh();
	(SmiEditor.selected = currentTab.holds[currentTab.holdIndex]).refresh();
	
	// 탭에 따라 홀드 여부 다를 수 있음
	refreshPaddingBottom();
}

window.onresize = function() {
	if (!tabs.length) return;
	tabs.forEach((tab) => {
		tab.holds.forEach((hold) => {
			hold.render();
		});
	});
}

window.deepCopyObj = function(obj) {
	if (obj && typeof obj == "object") {
		if (Array.isArray(obj)) {
			return JSON.parse(JSON.stringify(obj));
		}
		
		const out = {};
		for (let key in obj) {
			out[key] = deepCopyObj(obj[key]);
		}
		return out;
		
	} else {
		return obj;
	}
}
window.setDefault = function(target, dflt) {
	let count = 0; // 변동 개수... 쓸 일이 있으려나?
	for (let key in dflt) {
		if (typeof dflt[key] == "object") {
			if (Array.isArray(dflt[key])) {
				// 기본값이 배열
				if (Array.isArray(target[key])) {
					// 배열끼리는 덮어쓰지 않고 유지
				} else {
					// 기존에 배열이 아니었으면 오류로 간주
					target[key] = JSON.parse(JSON.stringify(dflt[key]));
					count++;
				}
			} else {
				// 기본값이 객체
				if (target[key] && (typeof target[key] == "object") && !Array.isArray(target[key])) {
					// 객체에서 객체로 기본값 복사
					count += setDefault(target[key], dflt[key]);
				} else {
					// 기존에 객체가 아니었으면 오류로 간주
					target[key] = deepCopyObj(dflt[key]);
					count++;
				}
			}
		} else {
			// 기본값이 기본형
			if (target[key] != null) {
				// 기존에 값 있으면 유지
			} else {
				// 기본값 복사
				target[key] = dflt[key];
				count++;
			}
		}
	}
	return count;
}

// C# 쪽에서 호출
window.init = function(jsonSetting, isBackup=true) {
	const funcSince = log("init start");
	
	if (!SmiEditor.tabPreset) {
		const preset = document.getElementById("tabPreset");
		SmiEditor.tabPreset = preset.cloneNode(true);
		SmiEditor.tabPreset.removeAttribute("id");
		preset.remove();
	}
	if (!SmiEditor.assHoldPreset) {
		const preset = document.getElementById("assHoldPreset");
		SmiEditor.assHoldPreset = preset.cloneNode(true);
		SmiEditor.assHoldPreset.removeAttribute("id");
		preset.remove();
	}
	if (!SmiEditor.stylePreset) {
		const preset = document.getElementById("holdStylePreset");
		SmiEditor.stylePreset = preset.cloneNode(true);
		SmiEditor.stylePreset.removeAttribute("id");
		preset.remove();
	}
	
	try {
		setting = JSON.parse(jsonSetting);
		if (typeof setting != "object") {
			if (!isBackup) {
				log("repairSetting");
				binder.repairSetting();
				return;
			}
		}
		
		const notified = checkVersion(setting.version);
		
		if (notified.style) {
			// 스타일 기본값이 바뀌었을 경우
			const css = setting.viewer.css.split("/*");
			
			// 주석 분리
			css[0] = [null, css[0]];
			for (let i = 1; i < css.length; i++) {
				const aCss = css[i].split("*/");
				css[i] = [aCss[0], aCss.slice(1).join("*/")];
			}
			
			// 내용 중 font-size 있으면 주석 처리
			for (let i = 0; i < css.length; i++) {
				const aCss =  css[i][1];
				const begin = aCss.indexOf("font-size");
				if (begin >= 0) {
					let end = aCss.indexOf(";", begin);
					if (end < 0) {
						end = aCss.length;
					} else {
						end++;
					}
					
					css[i][1] = aCss.substring(0, begin) + "/* " + aCss.substring(begin, end) + " font-size 비활성화 */" + aCss.substring(end);
				}
				css[i] = (css[i][0] ? `/* ${ css[i][0] } */` : "") + css[i][1];
			}
			
			setting.viewer.css = css.join("");
		}
		
		// C#에서 보내준 세팅값 오류로 빠진 게 있으면 채워주기
		if (!Array.isArray(setting)) {
			let count = setDefault(setting, DEFAULT_SETTING);
			if (setting.version != DEFAULT_SETTING.version) {
				setting.version = DEFAULT_SETTING.version;
				count++;
				
				if (notified.menu) {
					// 메뉴 기본값이 바뀌었을 경우
					
					DEFAULT_SETTING.menu.forEach((dMenu) => {
						let exist0 = false;
						
						const dMenu0 = dMenu[0];
						const dMenu0name = dMenu0.split("(&")[0];
						
						for (let si = 0; si < setting.menu.length; si++) {
							const sMenu = setting.menu[si];
							const sMenu0 = sMenu[0];
							const sMenu0name = sMenu0.split("(&")[0];
							
							if (sMenu0name == dMenu0name) {
								// 이름이 같은 메뉴를 찾았을 경우
								exist0 = true;
								
								if (sMenu0.indexOf("(&") < 0 && dMenu0.indexOf("(&") > 0) {
									// 단축키가 추가된 경우
									sMenu[0] = dMenu0;
									count++;
								}
								
								for (let dj = 1; dj < dMenu.length; dj++) {
									let exist1 = false;
									
									const dMenu1 = dMenu[dj];
									const dMenu1name = dMenu1.split("|")[0].split("(&")[0];
									
									for (let sj = 1; sj < sMenu.length; sj++) {
										const sMenu1 = sMenu[sj];
										const sMenu1name = sMenu1.split("|")[0].split("(&")[0];
										
										if (sMenu1name == dMenu1name) {
											// 이름이 같은 메뉴를 찾았을 경우
											exist1 = true;
											let updated = false;
											
											const sLen = sMenu1.indexOf("|");
											const dLen = dMenu1.indexOf("|");
											let sMenuName = sMenu1.substring(0, sLen);
											let dMenuName = dMenu1.substring(0, dLen);
											if (sMenuName.indexOf("(&") < 0 && dMenuName.indexOf("(&") > 0) {
												// 단축키가 추가된 경우
												sMenuName = dMenuName;
												updated = true;
											}
											
											let sMenuFunc = sMenu1.substring(sLen + 1);
											let dMenuFunc = dMenu1.substring(dLen + 1);
											if (sMenuFunc != dMenuFunc) {
												// 기능이 바뀐 경우
												sMenuFunc = dMenuFunc + ` /* ${ DEFAULT_SETTING.version } 이전: ${ sMenuFunc.replaceAll("*/", "*​/") } */`;
												updated = true;
											}
											if (updated) {
												sMenu[sj] = sMenuName + "|" + sMenuFunc;
												count++;
											}
											
											break;
										}
									}
									if (!exist1) {
										// 이름이 같은 메뉴를 못 찾았을 경우 - 메뉴 추가
										sMenu.push(dMenu1);
										count++;
									}
								}
								
								break;
							}
						}
						if (!exist0) {
							// 이름이 같은 메뉴를 못 찾았을 경우 - 메뉴 추가
							setting.menu.push(dMenu);
							count++;
						}
					});
				}
			}
			if (!setting.defStyle) {
				setting.defStyle = JSON.parse(JSON.stringify(DefaultStyle));
				setting.defStyle.Fontname = "맑은 고딕";
				count++;
			}
			Subtitle.DefaultStyle = setting.defStyle;
			Subtitle.DefaultStyle.Fontsize = Math.round(Number(setting.viewer.size) / 5.86 * (25.5 * 1.001) * 100) / 100;
			Subtitle.DefaultStyle.follow = "";
			if (count) {
				saveSetting();
			}
		} else {
			setting = deepCopyObj(DEFAULT_SETTING);
			saveSetting();
		}
		
	} catch (e) {
		console.log(e);
		
		if (!isBackup) {
			log("repairSetting");
			binder.repairSetting();
			return;
		}
		
		setting = deepCopyObj(DEFAULT_SETTING);
		saveSetting();
	}
	
	document.getElementById("btnAddHold").addEventListener("click", () => {
		if (tabs.length == 0) return;
		tabs[tabIndex].addHold();
	});
	const inputWeight = document.getElementById("inputWeight");
	inputWeight.addEventListener("input", () => {
		const weight = inputWeight.value;
		if (isFinite(weight)) {
			SmiEditor.sync.weight = setting.sync.weight = Number(weight);
		} else {
			alert("숫자를 입력하세요.");
			const cursor = inputWeight.selectionEnd - 1;
			inputWeight.value = SmiEditor.sync.weight;
			inputWeight.setSelectionRange(cursor, cursor);
		}
	});
	const inputUnit = document.getElementById("inputUnit");
	inputUnit.addEventListener("input", () => {
		const unit = inputUnit.value;
		if (isFinite(unit)) {
			SmiEditor.sync.unit = setting.sync.unit = Number(unit);
		} else {
			alert("숫자를 입력하세요.");
			const cursor = inputUnit.selectionEnd - 1;
			inputUnit.value = SmiEditor.sync.unit;
			inputUnit.setSelectionRange(cursor, cursor);
		}
	});
	document.getElementById("btnMoveToBack").addEventListener("click", () => {
		if (tabs.length == 0) return;
		const tab = tabs[tabIndex];
		const hold = tab.holds[tab.holdIndex];
		hold.moveSync(false);
		hold.focus();
	});
	document.getElementById("btnMoveToForward").addEventListener("click", () => {
		if (tabs.length == 0) return;
		const tab = tabs[tabIndex];
		const hold = tab.holds[tab.holdIndex];
		hold.moveSync(true);
		hold.focus();
	});
	
	const checkAutoFindSync = document.getElementById("checkAutoFindSync");
	checkAutoFindSync.addEventListener("click", () => {
		autoFindSync = checkAutoFindSync.checked;
		if (tabs.length == 0) return;
		const tab = tabs[tabIndex];
		tab.holds[tab.holdIndex].focus();
	});
	const checkTrustKeyframe = document.getElementById("checkTrustKeyframe");
	checkTrustKeyframe.addEventListener("click", () => {
		if (SmiEditor.trustKeyFrame = checkTrustKeyframe.checked) {
			document.getElementById("editor").classList.add   ("trust-keyframe");
		} else {
			document.getElementById("editor").classList.remove("trust-keyframe");
		}
		if (tabs.length == 0) return;
	});
	const forFrameSync = document.getElementById("forFrameSync");
	forFrameSync.addEventListener("contextmenu", () => {
		if (forFrameSync.classList.contains("disabled")) return; // 재생성 중일 땐 무시
		
		// 동영상 파일이 열려있을 때만 프레임 분석 진행
		const path = Subtitle.video.path;
		if (!path) {
			alert("동영상이 열려있지 않습니다.");
			return;
		}
		
		const ext = path.toLowerCase();
		if (ext.endsWith(".avi")
		 || ext.endsWith(".mp4")
		 || ext.endsWith(".mkv")
		 || ext.endsWith(".wmv")
		 || ext.endsWith(".ts")
		 || ext.endsWith(".m2ts")
		) {
			confirm("프레임 분석을 다시 할까요?", () => {
				Subtitle.video.fs = [];
				Subtitle.video.kfs = [];
				Subtitle.video.aegisubSyncs = null;
				forFrameSync.classList.add("disabled");
				document.getElementById("checkTrustKeyframe").disabled = true;
				binder.requestFrames(path, true);
			});
		} else {
			alert("동영상 파일이 아닙니다.");
		}
	});
	
	document.getElementById("btnNewTab").addEventListener("click", () => {
		openNewTab();
	});
	
	const tabSelector = document.getElementById("tabSelector");
	{	// 탭 스크롤 기능
		const ths = document.getElementById("ths");
		let from = null;
		tabSelector.addEventListener("mousedown", (e) => {
			from = {
					mouseX: e.screenX
				,	scroll: Number(ths.style.marginLeft.split("px")[0])
			}
		});
		window.addEventListener("mousemove", (e) => {
			if (!from) return;
			let scroll = from.scroll - from.mouseX + e.screenX;
			if (ths.clientWidth + scroll < tabSelector.clientWidth) {
				// 오른쪽에 불필요한 여백이 생기면 안 됨
				scroll = tabSelector.clientWidth - ths.clientWidth;
			}
			if (scroll > 0) {
				// 왼쪽에 여백이 생기면 안 됨
				scroll = 0;
			}
			ths.style.marginLeft = `${scroll}px`;
			body.style.cursor = "w-resize";
		});
		window.addEventListener("mouseup", (e) => {
			if (!from) return;
			body.style.cursor = null;
			from = null;
		});
		window.addEventListener("mousewheel", (e) => {
			let scroll = Number(ths.style.marginLeft.split("px")[0]) - e.deltaY;
			if (ths.clientWidth + scroll < tabSelector.clientWidth) {
				// 오른쪽에 불필요한 여백이 생기면 안 됨
				scroll = tabSelector.clientWidth - ths.clientWidth;
			}
			if (scroll > 0) {
				// 왼쪽에 여백이 생기면 안 됨
				scroll = 0;
			}
			ths.style.marginLeft = `${scroll}px`;
		});
	}
	tabSelector.addEventListener("click", (e) => {
		let el;
		
		if (el = e.target.closest(".btn-close-tab")) {
			e.preventDefault();
			
			const th = el.parentNode;
			
			let saved = true;
			{	const currentTab = eData(th).tab;
				for (let i = 0; i < currentTab.holds.length; i++) {
					if (currentTab.holds[i].getValue() != currentTab.holds[i].saved) {
						saved = false;
						break;
					}
				}
			}
			confirm((!saved ? "저장되지 않았습니다.\n" : "") + "탭을 닫으시겠습니까?", () => {
				const index = closeTab(th);
				
				setTimeout(() => {
					if (tabs.length) {
						if (!tabSelector.querySelector(".th.selected")) {
							// 현재 선택된 탭이 없음 = 선택돼있던 탭을 닫았을 경우
							tabIndex = Math.min(index, tabs.length - 1);
						} else {
							// 비활성 탭을 닫았을 경우
							if (index < tabIndex) {
								// 닫힌 탭보다 뒤면 1씩 당겨서 재선택
								tabIndex--;
							}
						}
						tabSelector.querySelectorAll(".th")[tabIndex].click();
					}
				}, 1);
			});
			return;
		}
		
		if (el = e.target.closest(".th")) {
			if (e.target.closest("#btnNewTab")) {
				return;
			}
			
			const currentTab = eData(el).tab;
			if (currentTab) {
				SmiEditor.selectTab(tabs.indexOf(currentTab));
			}
		}
	});
	{	// ASS 추가 스크립트 탭 선택기
		document.body.addEventListener("click", (e) => {
			let th = e.target.closest(".ass-tab-selector .th");
			if (!th) return;
			const selected = th.parentNode.querySelector(".th.selected");
			if (selected == th) return;
			selected.classList.remove("selected");
			th.classList.add("selected");
			th.parentNode.parentNode.querySelector(".ass-tab-body.selected").classList.remove("selected");
			th.parentNode.parentNode.querySelector(`.ass-tab-body.tab-ass-${th.getAttribute("data-tab")}`).classList.add("selected");
			
			if (th.getAttribute("data-tab") == "automation") {
				const aBody = tabs[tabIndex].aBodies.querySelector(".automation-body.selected");
				if (aBody) {
					const cm = eData(aBody).cm;
					cm.scrollTo(0, 0);
					setTimeout(() => {
						cm.refresh();
					}, 50);
				}
			}
		});
	}
	{	// 홀드 선택기 리사이즈 기능
		let from = null;
		document.body.addEventListener("mousedown", (e) => {
			const holdResizer = e.target.closest(".hold-resizer");
			if (holdResizer) {
				from = {
						tab: eData(holdResizer).owner
					,	mouseY: e.screenY
					,	height: holdResizer.offsetTop - 1
				}
			}
		});
		window.addEventListener("mousemove", (e) => {
			if (!from) return;
			const height = from.height - from.mouseY + e.screenY;
			from.tab.holdSelector.style.height = `${height}px`;
			const offsetHeight = from.tab.holdSelector.offsetHeight; // min-height를 고려한 최종 크기
			if (height < offsetHeight) {
				// 완전히 초기화해야 설정 배율 바꿀 때 따라감
				from.tab.holdSelector.style.height = '';
				from.tab.holdResizer.style.top = '';
				from.tab.holdArea.style.top = '';
			} else {
				from.tab.holdResizer.style.top = `${height + 1}px`;
				from.tab.holdArea.style.top = `${height + 4}px`;
			}
		});
		window.addEventListener("mouseup", (e) => {
			if (!from) return;
			from.tab.holds.forEach((hold) => {
				hold.refreshScroll();
			});
			from = null;
		});
	}
	
	document.getElementById("assSplitHoldSelector").addEventListener("click", (e) => {
		const btn = e.target.closest("button");
		if (btn) {
			const data = eData(btn);
			if (data.tab && data.style) {
				splitHold(data.tab, data.style);
			}
			document.getElementById("assSplitHoldSelector").close();
		}
	});
	
	{	const colorPicker = document.getElementById("colorPicker");
		colorPicker.addEventListener("keydown", (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (e.key == "Enter") {
				colorPicker.querySelector("button").click();
			} else if (e.key == "Escape") {
				colorPicker.close();
				SmiEditor.selected.cm.focus();
			}
		});
		colorPicker.querySelector("button").addEventListener("click", () => {
			SmiEditor.inputText(colorPicker.querySelector("input[type=color]").value.toUpperCase());
			colorPicker.close();
			SmiEditor.selected.cm.focus();
		});
		colorPicker.querySelector("input[type=color]").addEventListener("input", (e) => {
			const input = e.target;
			input.nextSibling.value = input.value.toUpperCase();
		});
		colorPicker.querySelector("input.color").addEventListener("input", (e) => {
			const input = e.target;
			const color = input.value;
			if (color.startsWith("#") && color.length == 7) {
				if (isFinite("0x" + color.substring(1))) {
					input.previousSibling.value = color;
				} else {
					return;
				}
			} else {
				return;
			}
		});
	}
	
	// 스크롤바에 마우스 올렸을 때 표현
	document.body.addEventListener("mousemove", (e) => {
		const textarea = e.target.closest("textarea");
		let editor = textarea;
		if (!editor) editor = e.target.closest(".CodeMirror-vscrollbar");
		if (!editor) editor = e.target.closest(".CodeMirror-hscrollbar");
		if (editor) {
			if (textarea) {
				if ((editor.clientWidth <= e.offsetX)
				 || (editor.clientHeight <= e.offsetY)
				) {
					document.body.classList.add("hover-scroll");
					return;
				}
			} else {
				document.body.classList.add("hover-scroll");
				return;
			}
		}
		document.body.classList.remove("hover-scroll");
	});
	document.body.addEventListener("mouseout", (e) => {
		document.body.classList.remove("hover-scroll");
	});
	
	// 여백 클릭해서 포커스 증발하면 에디터에 포커스 반환
	document.body.addEventListener("click", (e) => {
		if (document.activeElement == document.body && tabs.length) {
			const tab = tabs[tabIndex];
			if (tab && tab.holds.length) {
				tab.holds[tab.holdIndex]?.focus();
			}
		}
	});
	
	SmiEditor.activateKeyEvent();
	
	window.addEventListener("keydown", (e) => {
		if (e.key == "Escape") {
			if (SmiEditor.selected) {
				const hold = SmiEditor.selected;
				if (hold.styleArea) {
					// SMI 홀드 스타일 창 닫기
					if (hold.area.classList.contains("style")) {
						hold.area.classList.remove("style");
						if (SmiEditor.Viewer.window) {
							SmiEditor.Viewer.refresh();
						}
					}
				}
			}
			return;
		}
		if (e.altKey && !e.ctrlKey && !e.shiftKey) {
			// Alt+↔ 재생 제어
			switch (e.key) {
				case "ArrowLeft":
					// 뒤로
					e.preventDefault();
					SmiEditor.PlayerAPI.move(-SmiEditor.sync.move);
					SmiEditor.PlayerAPI.play();
					break;
				case "ArrowRight":
					// 앞으로
					e.preventDefault();
					SmiEditor.PlayerAPI.move(SmiEditor.sync.move);
					SmiEditor.PlayerAPI.play();
					break;
			}
		}
	});
	window.addEventListener("keyup", (e) => {
		if (e.metaKey) {
			// Win+방향키 이벤트 직후 창 위치 초기화
			switch (e.key) {
				case "ArrowLeft":
				case "ArrowUp":
				case "ArrowRight": {
					setTimeout(() => {
						moveWindowsToSetting();
					}, 1);
					break;
				}
			}
		}
	});
	
	setSetting(setting, true);
	SmiEditor.Viewer.open(); // 스타일 세팅 설정 완료 후에 실행
	moveWindowsToSetting();
	
	autoSaveTemp = setInterval(() => {
		saveTemp();
	}, setting.tempSave * 1000);
	
	log("init end", funcSince);
	
	binder.afterInit(setting.useTab ? 4 : 1);
}

window.setSetting = function(setting, initial=false) {
	const funcSince = log("setSetting start");
	
	const oldSetting = window.setting;
	
	// 탭 on/off 먼저 해야 height값 계산 가능
	if (setting.useTab) {
		document.body.classList.add   ("use-tab");
	} else {
		document.body.classList.remove("use-tab");
	}
	
	// 에디터 세팅은 고유명사도 자동완성에 포함
	const editorSetting = JSON.parse(JSON.stringify(setting));
	delete editorSetting.autoComplete.name;
	delete editorSetting.autoComplete.word;
	editorSetting.autoComplete["0"][1].push(...setting.autoComplete.name.list);
	editorSetting.autoComplete["0"][1].push(...setting.autoComplete.word.list);
	editorSetting.autoComplete["0"][1].sort();
	SmiEditor.setSetting(editorSetting);
	refreshAutoCompleteForAss();
	Smi.syncPreset = setting.sync.preset.replaceAll("{lang}", setting.sync.lang);
	
	if (initial) {
		if (setting.useHighlight == false) {
			// 문법 하이라이트 없는 버전에서 업데이트 시 기본값
			setting.highlight = { parser: "", style: "eclipse" };
			delete(setting.useHighlight);
		} else if (setting.useHighlight) {
			delete(setting.useHighlight);
		}
		if (oldSetting.scrollShow == undefined) {
			// 기존 사용자는 기존 스타일 스크롤바로 초기화
			setting.scrollShow = 0;
		}
		if (setting.viewer && setting.viewer.css) {
			delete (setting.viewer.css);
		}
	}
	if (initial
	 || (               oldSetting.size       !=                setting.size      )
	 || (               oldSetting.scrollShow !=                setting.scrollShow)
	 || (JSON.stringify(oldSetting.color)     != JSON.stringify(setting.color)    )
	 || (JSON.stringify(oldSetting.highlight) != JSON.stringify(setting.highlight))
	) {
		// 스타일 바뀌었을 때만 재생성
		if (setting.css) {
			delete(setting.css);
		}
		
		// 스크롤바 버튼 새로 그려야 함
		let button = "";
		let disabled = "";
		if (setting.scrollShow == 0) {
			const canvas = SmiEditor.canvas ?? (SmiEditor.canvas = document.createElement("canvas"));
			canvas.width = canvas.height = ((SB = (16 * setting.size)) + 1) * 2;
			
			const v1 = SB / 2;
			const v2 = SB + 1 + (SB / 2);
			const v15 = setting.size * 1.5;
			const v20 = setting.size * 2.0;
			const v35 = setting.size * 3.5;
			const c = canvas.getContext("2d");
			let x;
			let y;
			x = v1; y = v1; c.moveTo(x, y-v15); c.lineTo(x+v35, y+v20), c.lineTo(x-v35, y+v20); c.closePath();
			x = v1; y = v2; c.moveTo(x, y+v15); c.lineTo(x+v35, y-v20), c.lineTo(x-v35, y-v20); c.closePath();
			x = v2; y = v1; c.moveTo(x-v15, y); c.lineTo(x+v20, y-v35), c.lineTo(x+v20, y+v35); c.closePath();
			x = v2; y = v2; c.moveTo(x+v15, y); c.lineTo(x-v20, y+v35), c.lineTo(x-v20, y-v35); c.closePath();
			
			const r = Math.floor((Number("0x" + setting.color.border.substring(1,3)) + Number("0x" + setting.color.text.substring(1,3))) / 2);
			const g = Math.floor((Number("0x" + setting.color.border.substring(3,5)) + Number("0x" + setting.color.text.substring(3,5))) / 2);
			const b = Math.floor((Number("0x" + setting.color.border.substring(5,7)) + Number("0x" + setting.color.text.substring(5,7))) / 2);
			c.fillStyle = "#" + ((((r << 8) | g) << 8) + b).toString(16);
			c.fill();
			button = SmiEditor.canvas.toDataURL();
			
			c.fillStyle = setting.color.border;
			c.fill();
			disabled = SmiEditor.canvas.toDataURL();
		}
		fetch("lib/Jamaker.color.css").then(async (response) => {
			let preset = await response.text();
			let styleColor = document.getElementById("styleColor");
			if (!styleColor) {
				document.head.append(styleColor = document.createElement("style"));
				styleColor.id = "styleColor";
			}
			
			if (button.length) {
				preset = preset.replaceAll("[button]", button).replaceAll("[buttonDisabled]", disabled);
				document.body.classList.add   ("classic-scrollbar");
			} else {
				document.body.classList.remove("classic-scrollbar");
			}
			
			for (let name in setting.color) {
				preset = preset.replaceAll(`[${name}]`, setting.color[name]);
			}
			function setStyleWithHighlight() {
				// 문법 하이라이트 배경색 가져오기
				let editorHL = setting.color.editor;
				if (setting.highlight && setting.highlight.parser) {
					let hljs = document.getElementsByClassName("hljs");
					if (hljs.length) {
						hljs = hljs[0];
					} else {
						if (window.tempHljs) {
							hljs = window.tempHljs;
						} else {
							hljs = document.createElement("div");
							hljs.classList.add("hljs");
							hljs.style.display = "none";
							document.body.append(hljs);
						}
					}
					try {
						const rgb = getComputedStyle(hljs).backgroundColor;
						const rgbMatch = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+\.{0,1}\d*))?\)$/);
						if (rgbMatch) {
							editorHL = "#" + Color.hex(rgbMatch[1]) + Color.hex(rgbMatch[2]) + Color.hex(rgbMatch[3]);
						}
					} catch (e) {}
				}
				styleColor.innerHTML = preset.replaceAll("[editorHL]", editorHL);
			}
			
			if (initial || (JSON.stringify(oldSetting.highlight) != JSON.stringify(setting.highlight))) {
				// 문법 하이라이트 양식 바뀌었을 때만 재생성
				// 문법 하이라이트 세팅 중에 내용이 바뀔 수 있어서
				// 에디터 목록을 만들어서 넘기지 않고, 함수 형태로 넘김
				SmiEditor.setHighlight(setting.highlight, () => {
					const editors = [];
					tabs.forEach((tab) => {
						tab.holds.forEach((hold) => {
							editors.push(hold);
						});
						// Automation 에디터도 억지로 SmiEditor 배열에 끼워넣어서 갱신
						[...tabs[0].assHold.area.querySelectorAll(".automation-body")].forEach((aBody) => {
							const cm = eData(aBody).cm;
							editors.push({ refreshHighlight: function () { cm.refresh(); } });
						});
					});
					setStyleWithHighlight();
					
					return editors;
				});
			} else {
				setStyleWithHighlight()
			}
		});
		
		if (SmiEditor.Finder && SmiEditor.Finder.window) {
			if (SmiEditor.Finder.window.iframe?.contentWindow?.setColor) {
				// 찾기/바꾸기 내재화했을 경우
				SmiEditor.Finder.window.iframe.contentWindow.setColor(setting.color);
				
			} else if (SmiEditor.Finder.window.setColor) {
				// 찾기/바꾸기 별도 창일 경우
				SmiEditor.Finder.window.setColor(setting.color);
			}
		}
	}
	if (initial || (oldSetting.size != setting.size)) {
		fetch("lib/Jamaker.size.css").then(async (response) => {
			let preset = await response.text();
			
			let styleSize = document.getElementById("styleSize");
			if (!styleSize) {
				document.head.append(styleSize = document.createElement("style"));
				styleSize.id = "styleSize";
			}
			styleSize.innerHTML = preset.replaceAll("20px", (LH = (20 * setting.size)) + "px");
			
			SmiEditor.selected?.refresh();
			
			resizeTabSelector();
			
			tabs.forEach((tab) => {
				tab.updateHoldSelector();
			});
		});
		
		// 찾기/바꾸기 내재화했을 경우
		if (SmiEditor.Finder?.window?.iframe?.contentWindow?.setSize) {
			SmiEditor.Finder.window.iframe.contentWindow.setSize(setting.size);
			const w = 440 * setting.size;
			const h = 220 * setting.size;
			SmiEditor.Finder.window.frame.css({
					top: (window.innerHeight - h) / 2
				,	left: (window.innerWidth - w) / 2
				,	width: w
				,	height: h
			});
		}
	}
	{
		if (setting.sync.kLimit == undefined) {
			setting.sync.kLimit = 200;
		}
		SmiEditor.followKeyFrame = setting.sync.kframe;
		SmiEditor.limitKeyFrame  = setting.sync.kLimit;
		
		binder.setThumbnailSize(setting.sync.width, setting.sync.height);
	}
	
	// 기본 단축키
	SmiEditor.withCtrls["N"] = newFile;
	SmiEditor.withCtrls["O"] = openFile;
	SmiEditor.withCtrls["S"] = saveFile;
	SmiEditor.withCtrls["s"] = closeCurrentTab; // Ctrl+F4
	SmiEditor.withCtrls.reserved += "NOSs";
	
	// 가중치 등
	document.getElementById("inputWeight").value = setting.sync.weight;
	document.getElementById("inputUnit"  ).value = setting.sync.unit  ;
	if (setting.sync.frame) {
		document.getElementById("forFrameSync").style.display = "inline";
	} else {
		document.getElementById("forFrameSync").style.display = "none";
	}
	
	SmiEditor.scrollMargin = setting.scrollMargin;
	AssEvent.useAlignDialogue = setting.viewer.useAlign;
	AssEvent.rubyPos = (Number(setting.viewer.rubyPos) / 100);
	
	{
		const dll = setting.player.control.dll;
		if (dll) {
			const playerSetting = setting.player.control[dll];
			if (playerSetting) {
				binder.setPlayer(dll, playerSetting.path, playerSetting.withRun, setting.player.window.use);
			}
		}
	}
	
	Combine.css = setting.viewer.css;
	if (!setting.defStyle) {
		setting.defStyle = {
				"Fontname": "맑은 고딕"
			,	"Fontsize": 80
			,	"PrimaryColour"  : "#FFFFFF"
			,	"SecondaryColour": "#FF0000"
			,	"OutlineColour"  : "#000000"
			,	"BackColour"     : "#000000"
			,	"PrimaryOpacity"  : 255
			,	"SecondaryOpacity": 255
			,	"OutlineOpacity"  : 255
			,	"BackOpacity"     : 255
			,	"Bold"     : true
			,	"Italic"   : false
			,	"Underline": false
			,	"StrikeOut": false
			,	"ScaleX": 100
			,	"ScaleY": 100
			,	"Spacing": 0
			,	"Angle": 0
			,	"BorderStyle": false
			,	"Outline": 4
			,	"Shadow": 0
			,	"Alignment": 2
			,	"MarginL": 64
			,	"MarginR": 64
			,	"MarginV": 40
			,	"output": 3
			,	"follow": ""
		}
	}
	Subtitle.DefaultStyle = setting.defStyle;
	Subtitle.DefaultStyle.Fontsize = Math.round(Number(setting.viewer.size) / 5.86 * (25.5 * 1.001) * 100) / 100;
	
	[...document.querySelectorAll("input[name=Fontname]")].forEach((input) => {
		input.placeholder = Subtitle.DefaultStyle.Fontname;
	});
	SmiEditor.stylePreset.querySelector("input[name=Fontname]").placeholder = Subtitle.DefaultStyle.Fontname;
	
	{
		if (!menustrip) {
			document.body.append((menustrip = new MenuStrip()).view);
			MenuStrip.prototype._unfocus = MenuStrip.prototype.unfocus;
			MenuStrip.prototype.unfocus = function() {
				if (!this._unfocus() && SmiEditor.selected) {
					// 포커스 반환 실패 시 에디터 활성화
					SmiEditor.selected.focus();
				}
			}
		}
		menustrip.setMenus(setting.menu);
	}
	
	window.setting = JSON.parse(JSON.stringify(setting));
	
	// 새 파일 양식은 세팅 로딩이 완료된 후에 갖춰짐
	if (!setting.useTab && !tabs.length) {
		// 탭 기능 껐을 땐 에디터 하나 열린 상태
		newFile();
	}
	
	log("setSetting end", funcSince);
}
window.moveWindowsToSetting = function() {
	binder.moveWindow("editor"
			, setting.window.x
			, setting.window.y
			, setting.window.width
			, setting.window.height
			, true);
	SmiEditor.Viewer.moveWindowToSetting();
	SmiEditor.Addon .moveWindowToSetting();
	if (setting.player.window.use) {
		binder.moveWindow("player"
				, setting.player.window.x
				, setting.player.window.y
				, setting.player.window.width
				, setting.player.window.height
				, true);
		// TODO: false->true일 때 플레이어 위치 다시 구하기?
	}
	binder.setFollowWindow(setting.window.follow);
	
	// 창 위치 초기화 후 호출
	setTimeout(() => { refreshPaddingBottom(); }, 1);
	setTimeout(() => { refreshPaddingBottom(); }, 100); // 딜레이 버그 보완책으로 한 번 더 돌림
	
	// 설정에 따른 이동이었으면 웹샘플에서 설정창 맨 위로
	binder.focus("setting");
}

// C# 쪽에서 호출
window.setDpiBy = function(width) {
	// C#에서 보내준 창 크기와 js에서 구한 브라우저 크기의 불일치를 이용해 DPI 배율을 구함
	setTimeout(() => {
		DPI = (width + 8) / (window.outerWidth + 10);
	}, 1000); // 로딩 덜 됐을 수가 있어서 딜레이 줌
}

window.playerDlls = [];
window.highlights = [];
// C# 쪽에서 호출
window.setPlayerDlls = function(dlls) {
	playerDlls = dlls.split("\n");
}
window.setHighlights = function(list) {
	highlights = list.split("\n");
}

window.openSetting = function() {
	SmiEditor.settingWindow = window.open("setting.html", "setting", "scrollbars=no,location=no,resizable=no,width=1,height=1");
	binder.moveWindow("setting"
			, (setting.window.x < setting.player.window.x && setting.window.width < 880)
			  ? (setting.window.x + (40 * DPI))
			  : (setting.window.x + setting.window.width - (840 * DPI))
			, setting.window.y + (40 * DPI)
			, 800 * DPI
			, Math.min((600+30) * DPI, setting.window.height - (80 * DPI))
			, false);
	binder.focus("setting");
	return SmiEditor.settingWindow;
}
window.saveSetting = function() {
	if (window.binder) {
		binder.saveSetting(stringify(setting));
	}
}
window.refreshPaddingBottom = function() {
	// 에디터 하단 여백 재조정
	const holdTop = tabs.length ? Number(tabs[tabIndex]?.area.querySelector(".holds").offsetTop) : 0;
	const padding = document.getElementById("editor").offsetHeight - holdTop - LH;
	const append = `\n#editor .input textarea { padding-bottom: ${ padding - 2 - SB }px; }`
	             + `\n.hold > .col-sync > div:first-child { height: ${ padding - 1 }px; }`;
	
	let stylePaddingBottom = document.getElementById("stylePaddingBottom");
	if (!stylePaddingBottom) {
		document.head.append(stylePaddingBottom = document.createElement("style"));
		stylePaddingBottom.id = "stylePaddingBottom";
	}
	stylePaddingBottom.innerHTML = append;
}

window.openHelp = function(name) {
	const url = (name.substring(0, 4) == "http") ? name : `help/${ name.replaceAll("..", "").replaceAll(":", "") }.html`;
	SmiEditor.helpWindow = window.open(url, "help", "scrollbars=no,location=no,resizable=no,width=1,height=1");
	binder.moveWindow("help"
			, (setting.window.x < setting.player.window.x && setting.window.width < 880)
			  ? (setting.window.x + (40 * DPI))
			  : (setting.window.x + setting.window.width - (840 * DPI))
			, setting.window.y + (40 * DPI)
			, 800 * DPI
			, (600+30) * DPI
			, false);
	binder.focus("help");
}

window.runIfCanOpenNewTab = function(func) {
	tabToCloseAfterRun = null;
	if (!setting.useTab) {
		// 탭 미사용 -> 현재 파일 닫기
		if (tabs.length) {
			const currentTab = tabs[0];
			const ths = document.getElementById("ths");
			const firstTh = (ths.childNodes.length > 1) ? ths.childNodes[0] : null;
			for (let i = 0; i < currentTab.holds.length; i++) {
				if (!currentTab.isSaved()) {
					confirm("현재 파일을 닫을까요?", () => {
						tabToCloseAfterRun = firstTh;
						func();
					});
					return;
				}
			}
			tabToCloseAfterRun = firstTh;
		}
	}
	if (func) func();
}
window.closeTab = function(th) {
	const targetTab = eData(th).tab;
	const index = tabs.indexOf(targetTab);
	tabs.splice(index, 1);
	targetTab.area.remove();
	th.remove();
	
	resizeTabSelector();
	
	SmiEditor.selected = null;
	SmiEditor.Viewer.refresh();
	return index;
}
window.closeCurrentTab = function() {
	if (setting.useTab && tabs.length && tabs[tabIndex]) {
		document.getElementById("tabSelector").querySelectorAll(".th")[tabIndex].querySelector(".btn-close-tab").click();
	}
}
window.resizeTabSelector = function(scrollToEnd=false) {
	const ths = document.getElementById("ths");
	ths.style.transition = "0s";
	
	let width = 0;
	[...ths.childNodes].forEach((th) => {
		width += th.getBoundingClientRect().width;
	});
	ths.style.width = `${width}px`;
	ths.style.transition = null;
	
	setTimeout(() =>  {
		let scroll = Number(ths.style.marginLeft.split("px")[0]);
		if (scrollToEnd) {
			// 새 탭이면 오른쪽 끝으로 스크롤
			scroll = tabSelector.clientWidth - width;
		} else if (width + scroll < tabSelector.clientWidth) {
			// 오른쪽에 불필요한 여백이 생기면 안 됨
			scroll = tabSelector.clientWidth - width;
		}
		if (scroll > 0) {
			// 왼쪽에 여백이 생기면 안 됨
			scroll = 0;
		}
		ths.style.marginLeft = `${scroll}px`;
	}, 1);
}

window.newFile = function() {
	document.getElementById("assSplitHoldSelector").close();
	runIfCanOpenNewTab(openNewTab);
}

window.openFile = function(path, text, forVideo, confirmed=false) {
	const funcSince = log("openFile start");
	
	document.getElementById("assSplitHoldSelector").close();
	
	if (path?.toLowerCase().endsWith(".ass")) {
		// 연동 ASS 파일 열기
		loadAssFile(text);
		
	} else if (confirmed) {
		// 현재 파일 닫는 걸 승인하고 파일 열기 대화상자를 거쳐서 온 경우
		openNewTab(text, path, forVideo);
		
	} else {
		// C#에서 파일 열 동안 canOpenNewTab 결과가 달라질 리는 없겠지만, 일단은 바깥에서 감싸주기
		runIfCanOpenNewTab(() => {
			if (text) {
				// 새 탭 열기
				openNewTab(text, path, forVideo);
			} else {
				// C#에서 파일 열기 대화상자 실행
				binder.openFile();
			}
		});
	}
}
window.openFileForVideo = function() {
	runIfCanOpenNewTab(() => {
		// C#에서 동영상의 자막 파일 탐색
		binder.openFileForVideo();
	});
}

let lastSave = 0; // 과도한 저장(Ctrl+S가 눌리거나 한 경우) 중복 실행 방지용
let exporting = false;
window.saveFile = function(asNew, isExport) {
	const now = new Date().getTime();
	if (lastSave > (now - 5000)) {
		// 중복 실행인 경우 실행하지 않음
		// 5초를 넘긴 경우는 튕긴 걸로 간주해서 허용
		return;
	}
	lastSave = now;
	
	setTimeout(async () => {
		const funcSince = log("saveFile start");
		
		const currentTab = tabs[tabIndex];
		let syncError = null;
		
		currentTab.holds.forEach((hold, i) => {
			hold.remember();
			
			if (syncError) return;
			for (let j = 0; j < hold.lines.length; j++) {
				const line = hold.lines[j];
				if (line.LEFT?.classList.contains("error") || line.LEFT?.classList.contains("equal")) {
					syncError = [i, j];
					break;
				}
			}
		});
		
		let path = currentTab.path;
		if (!path) {
			// 파일 경로가 없으면 다른 이름으로 저장 대화상자 필요
			asNew = true;
		}
		
		// 저장 전 일괄치환
		if (setting.replace.length > 0) {
			currentTab.replaceBeforeSave();
		}
		
		if (asNew) {
			path = "";
		} else if (isExport) {
			// 내보내기용 파일명 생성
			if (window.chrome?.webview || (binder && !binder._)) {
				const index = path.lastIndexOf("/");
				const prefix = "_"; // 설정 만들기?
				path = path.substring(0, index + 1) + prefix + path.substring(index + 1);
			} else {
				path = "";
				alert("웹버전에서는 파일명 지정이 필수입니다.");
			}
		}
		
		let withSmi = isExport ? null : currentTab.withSmi; // SMI 내보내기 시엔 처리하지 않음
		let smiPath = "";
		if (withSmi) {
			// 프로젝트 파일 경로 기반으로
			if (path) {
				if (path.toLowerCase().endsWith(".sami")
				 || path.toLowerCase().endsWith(".smi")) {
					withSmi = false; // smi 파일을 직접 프로젝트로 쓰는 경우 별도 저장 없음
					
				} else {
					if (path.indexOf("\\") > 0 || path.indexOf("/") >= 0) {
						// 웹샘플 파일명이면 여기로 못 들어옴
						const ext = withSmi; // smi 대신 sami일 수도 있음
						if (path.toLowerCase().endsWith(".jmk")) {
							smiPath = path.substring(0, path.length - 3) + ext;
						} else {
							smiPath = path + "." + ext;
						}
					} else if (currentTab.smiPath) {
						// 웹샘플에서 이미 저장한 적 있을 경우
						smiPath = currentTab.smiPath;
					}
				}
			} else {
				if (currentTab.smiPath) currentTab.smiPath = null;
				await alert("최초 프로젝트 파일 생성 시엔 SMI 파일이 생성되지 않습니다.");
				withSmi = false;
			}
		}
		
		let withSrt = isExport ? null : currentTab.withSrt; // SMI 내보내기 시엔 처리하지 않음
		let srtPath = "";
		if (withSrt) {
			// 프로젝트 파일 경로 기반으로
			if (path) {
				if (path.indexOf("\\") > 0 || path.indexOf("/") >= 0) {
					// 웹샘플 파일명이면 여기로 못 들어옴
					const ext = withSrt;
					if (path.toLowerCase().endsWith(".sami")) {
						srtPath = path.substring(0, path.length - 4) + ext;
					} else if (path.toLowerCase().endsWith(".smi")) {
						srtPath = path.substring(0, path.length - 3) + ext;
					} else if (path.toLowerCase().endsWith(".jmk")) {
						srtPath = path.substring(0, path.length - 3) + ext;
					} else {
						srtPath = path + "." + ext;
					}
				} else if (currentTab.srtPath) {
					// 웹샘플에서 이미 저장한 적 있을 경우
					srtPath = currentTab.srtPath;
				}
			} else {
				if (currentTab.srtPath) currentTab.srtPath = null;
				await alert("최초 SMI 파일 생성 시엔 SRT 파일이 생성되지 않습니다.");
				withSmi = false;
			}
		}
		
		let withAss = isExport ? null : currentTab.withAss; // SMI 내보내기 시엔 처리하지 않음
		if (withAss) {
			const appendFile = currentTab.getAdditionalToAss();
			const appendStyles = appendFile.getStyles();
			
			const assStyles = {};
			{
				appendStyles.body.forEach((assStyle) => {
					const arrStyle = [];
					arrStyle.push(assStyle.Fontname);
					arrStyle.push(assStyle.Fontsize);
					arrStyle.push(assStyle.PrimaryColour  );
					arrStyle.push(assStyle.SecondaryColour);
					arrStyle.push(assStyle.OutlineColour  );
					arrStyle.push(assStyle.BackColour     );
					arrStyle.push(assStyle.Bold       );
					arrStyle.push(assStyle.Italic     );
					arrStyle.push(assStyle.Underline  );
					arrStyle.push(assStyle.StrikeOut  );
					arrStyle.push(assStyle.ScaleX     );
					arrStyle.push(assStyle.ScaleY     );
					arrStyle.push(assStyle.Spacing    );
					arrStyle.push(assStyle.Angle      );
					arrStyle.push(assStyle.BorderStyle);
					arrStyle.push(assStyle.Outline    );
					arrStyle.push(assStyle.Shadow     );
					arrStyle.push(assStyle.Alignment  );
					arrStyle.push(assStyle.MarginL    );
					arrStyle.push(assStyle.MarginR    );
					arrStyle.push(assStyle.MarginV    );
					assStyles[assStyle.Name] = SmiFile.parseStyle(arrStyle.join(","));
					assStyles[assStyle.Name].orig = assStyle;
				});
				
				const hold = currentTab.holds[0];
				const saveStyle = SmiFile.toSaveStyle(hold.style);
				
				const assStyle = assStyles["Default"];
				if (assStyle) {
					if (assStyle && SmiFile.toSaveStyle(assStyle) != saveStyle) {
						alert("ASS 추가 스크립트에서 설정한 스타일과 홀드의 스타일이 다릅니다.\n[메인] 홀드 스타일을 수정합니다.");
						hold.setStyle(assStyle);
					}
					assStyle.orig.hasHold = true;
				}
			}
			const smiStyles = {};
			for (let i = 1; i < currentTab.holds.length; i++) {
				const hold = currentTab.holds[i];
				const saveStyle = SmiFile.toSaveStyle(hold.style);
				
				const assStyle = assStyles[hold.name];
				if (assStyle) {
					// ASS 스타일이 있으면 따라감
					if (SmiFile.toSaveStyle(assStyle) != saveStyle) {
						alert(`ASS 추가 스크립트에서 설정한 스타일과 홀드의 스타일이 다릅니다.\n[${hold.name}] 홀드 스타일을 수정합니다.`);
						hold.setStyle(assStyle);
					}
					assStyle.orig.hasHold = true;
					
				} else {
					// ASS 스타일이 없으면 홀드 스타일끼리 비교
					if (typeof smiStyles[hold.name] == "string") {
						if (smiStyles[hold.name] != saveStyle) {
							const from = hold.name;
							let to = null;
							for (let j = 1; ; j++) {
								to = hold.name + j;
								if (typeof smiStyles[to] == "undefined") {
									break;
								}
							}
							alert(`같은 이름의 홀드끼리 스타일이 일치하지 않습니다.\n임의로 이름을 변경합니다.\n${from} -> ${to}`);
							hold.name = to;
							hold.selector.querySelector(".hold-name > span").innerText = (hold.owner.holds.indexOf(hold) + "." + hold.name);
							hold.selector.title = hold.name;
							hold.afterChangeSaved(hold.isSaved());
							smiStyles[hold.name] = saveStyle;
						}
					} else {
						smiStyles[hold.name] = saveStyle;
					}
				}
			}
			
			let removeCount = 0;
			const requiredStyles = [];
			appendStyles.body.forEach((item) => {
				if (item.hasHold) {
					removeCount++;
				} else {
					requiredStyles.push(item);
				}
			});
			if (removeCount) {
				appendStyles.body = requiredStyles;
				
				const appendWithoutEvents = new AssFile(" ");
				for (let i = 0; i < appendFile.parts.length; i++) {
					const part = appendFile.parts[i];
					if (part.name == "Events") continue;
					appendWithoutEvents.parts.push(part);
				}
				currentTab.area.querySelector(".tab-ass-appends textarea").value = appendWithoutEvents.toText();
			}
		}
		
		let assPath = "";
		if (withAss) {
			// 프로젝트 파일 경로 기반으로
			if (path) {
				if (path.indexOf("\\") > 0 || path.indexOf("/") >= 0) {
					// 웹샘플 파일명이면 여기로 못 들어옴
					const ext = withAss; // ass 대신 ssa일 수도 있음
					if (path.toLowerCase().endsWith(".sami")) {
						assPath = path.substring(0, path.length - 4) + ext;
					} else if (path.toLowerCase().endsWith(".smi")) {
						assPath = path.substring(0, path.length - 3) + ext;
					} else if (path.toLowerCase().endsWith(".jmk")) {
						assPath = path.substring(0, path.length - 3) + ext;
					} else {
						assPath = path + "." + ext;
					}
				} else if (currentTab.assPath) {
					// 웹샘플에서 이미 저장한 적 있을 경우
					assPath = currentTab.assPath;
				}
			} else {
				if (currentTab.assPath) currentTab.assPath = null;
				await alert("최초 SMI 파일 생성 시엔 ASS 파일이 생성되지 않습니다.");
				withAss = false;
			}
		}
		
		log("saveFile end", funcSince);
		
		async function saveAfterConfirm() {
			lastSave = new Date().getTime();
			
			let saveText = "";
			if (path.toLowerCase().endsWith(".jmk")) {
				const withFs = setting.sync.jmk && Subtitle.video.fs;
				const withKfs = withFs && setting.sync.kfs;
				// 프로젝트 파일에선 정규화하지 않고 원본 저장만 진행
				saveText = currentTab.getSaveText(false, false, 3, withFs, withKfs);
			} else {
				const withFs = (withAss || withSrt) && setting.sync.jmk && setting.sync.smi && Subtitle.video.fs;
				const withKfs = withFs && setting.sync.kfs;
				saveText = currentTab.getSaveText(setting.saveWithNormalize, true, (exporting = isExport) ? -1 : 1, withFs, withKfs);
			}
			
			const saveFrom = log("binder.save start");
			binder.save(tabIndex, saveText, path, 0/*jmk*/);
			log("binder.save end", saveFrom);
			
			// TODO: 위에서 await 걸고 최종 파일명을 받아올까 생각해 봤는데
			//       처음 저장할 때 플레이어에 파일명 요청하고 콜백 받아오는 부분이 있어서 안 됨...
			// 저게 된다면 withSmi / withSrt / withAss 관련 작업이 이쪽으로 와야 함
			
			if (withSmi || withSrt) {
				// 위에서 getSaveText 과정에서 hold.text는 채워짐
				const smiFile = SmiFile.holdsToParts(currentTab.holds, setting.saveWithNormalize, true, -1)[0];
				
				if (withSmi) {
					const saveSmiFrom = log("binder.save smi start");
					binder.save(tabIndex, smiFile.toText(-1), smiPath, 1/*smi*/);
					log("binder.save smi end", saveSmiFrom);
				}
				if (withSrt) {
					// 홀드 결합 이전의 원본 그대로 SRT 자막을 만들면 홀드 상하 배치가 섞여버리므로
					// SMI 결과물을 기반으로 생성함
					const saveSrtFrom = log("binder.save srt start");
					binder.save(tabIndex, new SrtFile().fromSyncs(smiFile.toSyncs()).toText(), srtPath, 3/*srt*/);
					log("binder.save srt end", saveSrtFrom);
				}
			}
			if (withAss) {
				if (Subtitle.video.fs.length) {
					const assText = (await currentTab.toAss()).toText(true);
					
					const saveAssFrom = log("binder.save ass start");
					binder.save(tabIndex, assText, assPath, 2/*ass*/);
					log("binder.save ass end", saveAssFrom);
					
				} else {
					alert("동영상 프레임 분석이 끝나야 ASS 파일을 생성할 수 있습니다.");
				}
			}
			
			lastSave = 0;
		}
		
		if (syncError) {
			confirm("싱크 오류가 있습니다.\n저장하시겠습니까?", function() {
				saveAfterConfirm();
				
			}, function() {
				const hold = currentTab.holds[syncError[0]];
				currentTab.selectHold(hold);
				
				const lineNo = syncError[1];
				const cursor = (lineNo ? hold.getValue().split("\n").slice(0, lineNo).join("\n").length + 1 : 0);
				hold.setCursor(cursor);
				if (hold.scrollToCursor) hold.scrollToCursor(lineNo);
			});
		} else {
			saveAfterConfirm();
		}
	});
}

// 저장 후 C# 쪽에서 호출
window.afterSaveFile = function(tabIndex, path) { // 저장 도중에 탭 전환할 수 있어서 파라미터로 유지함
	const funcSince = log("afterSaveFile start");
	
	const currentTab = tabs[tabIndex];
	if (exporting) {
		// 내보내기 동작일 땐 상태 바꾸지 않음
		exporting = false;
		return;
	}
	currentTab.holds.forEach((hold) => {
		hold.saved = hold.getValue();
		hold.savedPos = hold.pos;
		hold.savedName = hold.name;
		hold.savedStyle = SmiFile.toSaveStyle(hold.style);
		if (hold.assEditor) {
			hold.assEditor.setSaved();
		}
	});
	currentTab.assHold.assEditor.setSaved();
	currentTab.path = path;
	const title = path ? ((path.length > 14) ? ("..." + path.substring(path.length - 14, path.length - 4)) : path.substring(0, path.length - 4)) : "새 문서";
	const span = document.getElementById("tabSelector").querySelectorAll(".th")[tabIndex].querySelector("span");
	span.innerText = title;
	span.title = path ? path : title;
	currentTab.holdEdited = false;
	currentTab.savedHolds = currentTab.holds.slice(0);
	
	// savedHolds가 교체된 후에 저장 여부 체크
	currentTab.onChangeSaved();
	
	log("afterSaveFile end", funcSince);
}
// 웹버전에서만 활용
window.afterSaveSmiFile = function(tabIndex, path) {
	tabs[tabIndex].smiPath = path;
}
// 웹버전에서만 활용
window.afterSaveAssFile = function(tabIndex, path) {
	tabs[tabIndex].assPath = path;
}
// 웹버전에서만 활용
window.afterSaveSrtFile = function(tabIndex, path) {
	tabs[tabIndex].srtPath = path;
}

// TODO: 임시 저장은 현재 탭에서만 동작 중
//       모든 탭에 대해 진행할 필요가 있는지?
window.saveTemp = function() {
	const currentTab = tabs[tabIndex];
	if (!currentTab) {
		return;
	}
	const funcSince = log("saveTemp start");
	
	// 마지막 임시 저장 이후 변경 사항 없으면 무시
	const texts = [];
	let isChanged = false;
	currentTab.holds.forEach((hold, i) => {
		const text = texts[i] = hold.getValue();
		if (text == hold.tempSavedText) {
			return;
		}
		isChanged = true;
	});
	
	if (isChanged) {
		const path = currentTab.path ? currentTab.path : "\\new.jmk";
		binder.saveTemp(currentTab.getSaveText(false, false), path);
		currentTab.holds.forEach((hold, i) => {
			hold.tempSavedText = texts[i];
		});
		currentTab.area.classList.add("tmp-saved");
	}
	log("saveTemp end", funcSince);
}

let _for_video_ = false;
window.openNewTab = function(text, path, forVideo) {
	if (tabToCloseAfterRun) {
		closeTab(tabToCloseAfterRun);
		tabToCloseAfterRun = null;
	}
	const funcSince = log("openNewTab start");
	
	const texts = [];
	if (path) {
		if (path.substring(path.length - 4).toUpperCase() == ".SRT") {
			// SRT 파일 불러왔을 경우 SMI로 변환
			path = path.substring(0, path.length - 4) + ".smi";
			texts.push(text = srt2smi(text));
		}
	}
	
	const title = path ? ((path.length > 14) ? ("..." + path.substring(path.length - 14, path.length - 4)) : path.substring(0, path.length - 4)) : "새 문서";
	
	const tab = new Tab(text ? text : setting.newFile, path);
	tabs.push(tab);
	document.getElementById("editor").append(tab.area);
	
	const th = tab.th = document.createElement("div");
	th.classList.add("th");
	th.title = path ? path : title;
	{	const span = document.createElement("span");
		span.innerText = title;
		th.append(span);
	}
	{	const button = document.createElement("button");
		button.type = "button";
		button.classList.add("btn-close-tab");
		button.innerText = "×";
		th.append(button);
	}
	document.getElementById("btnNewTab").before(th);
	resizeTabSelector(true);
	
	_for_video_ = forVideo;
	eData(th, { tab: tab });
	th.click();
	
	if (path?.indexOf(":")) { // 웹버전에선 온전한 파일 경로를 얻지 못해 콜론 없음
		let withAss = false;
		{
			const match = /<sami( [^>]*)*>/gi.exec(text);
			if (match && match[1]) {
				const attrs = match[1].toUpperCase().split(" ");
				for (let i = 0; i < attrs.length; i++) {
					if (attrs[i] == "ASS") {
						withAss = true;
						break;
					}
				}
			}
		}
	}
	log("openNeweTab end", funcSince);
	
	return tab;
}
// C# 쪽에서 호출
window.setFFmpegVersion = function(ffmpeg, ffprobe) {
	Subtitle.video.ffmpeg = ffmpeg;
	Subtitle.video.ffprobe = ffprobe;
}
// C# 쪽에서 호출
window.confirmLoadVideo = function(path) {
	setTimeout(() => {
		confirm("동영상 파일을 같이 열까요?\n" + path, function() {
			binder.loadVideoFile(path);
		});
	}, 1);
}

// C# 쪽에서 호출
window.setVideo = function(path) {
	if (Subtitle.video.path == path) return;
	log("setVideo: " + path);
	
	Subtitle.video.path = path;
	Subtitle.video.fs = [];
	Subtitle.video.kfs = [];
	Subtitle.video.aegisubSyncs = null;
	document.getElementById("forFrameSync").classList.add("disabled");
	document.getElementById("checkTrustKeyframe").disabled = true;
	
	// 동영상 파일이 열려있을 때만 프레임 분석 진행
	const ext = path.toLowerCase();
	if (ext.endsWith(".avi")
	 || ext.endsWith(".mp4")
	 || ext.endsWith(".mkv")
	 || ext.endsWith(".wmv")
	 || ext.endsWith(".ts")
	 || ext.endsWith(".m2ts")
	) {
		Subtitle.video.isAudio = false;
		binder.requestFrames(path, false);
		
	} else {
		// 오디오 파일을 불러온 경우 ms 단위 싱크로 동작
		Subtitle.video.isAudio = true;
		Subtitle.video.FR = 1000000;
		Subtitle.video.FL = 1;
	}
}
// C# 쪽에서 호출 - requestFrames
window.setVideoInfo = function(w=1920, h=1080, fr=23976) {
	log(`setVideoInfo: ${w}, ${h}`);
	
	tabs.forEach((tab, i) => {
		const playResX = tab.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
		const playResY = tab.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
		
		if (!playResX || !playResY) {
			// 원래 값이 없었으면 지금 불러온 영상에 맞춰줌
			tab.area.querySelector("div.tab-ass-appends input.inputPlayResX").value = w;
			tab.area.querySelector("div.tab-ass-appends input.inputPlayResY").value = h;
		}
	});
	const tab = tabs[tabIndex];
	if (tab && tab.withAss) {
		const playResX = tab.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
		const playResY = tab.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
		
		if (playResX && playResY) {
			if ((w / h) != (playResX / playResY)) {
				// 동영상을 연 다음 탭을 전환하는 경우엔 이 알림이 뜨지 않음 - 사용자의 몫
				alert("동영상 화면비가 ASS 자막 설정과 다릅니다.");
			}
		}
	}
	
	Subtitle.video.width = w;
	Subtitle.video.height = h;
	
	// 프레임 시간을 직접 활용하면서 fps값은 거의 안 쓰이게 됐지만
	// fkf 생성에 오래 걸리거나 할 수 있으므로 일단 남겨둠
	if (fr == 23975) {
		fr = 23975.7; // 일부 영상 버그
	}
	Subtitle.video.FL = 1000000 / (Subtitle.video.FR = fr);
}
// C# 쪽에서 호출 - requestFrames
window.loadFkf = function(fkfName) {
	log("loadFkf start: " + fkfName);
	// C# 파일 객체를 직접 js 쪽에 전달할 수 없으므로, 정해진 경로의 파일을 ajax 형태로 가져옴
	// base64 거치는 방법도 있긴 한데, 어차피 캐시를 재활용하는 경우라면 한 번만 거치는 게 나음
	fetch("../temp/fkf/" + encodeURIComponent(fkfName)).then(async (response) => {
		afterLoadFkfFile(await response.arrayBuffer());
	}).catch(() => {
		// 실패했어도 프로그레스바는 없애줌
		Progress.set("#forFrameSync", 0);
	});
}
// 웹버전 샘플에서 fkf 파일 드래그로 열었을 경우
window.loadFkfFile = function(file) {
	log("loadFkfFile start");
	const fr = new FileReader();
	fr.onload = function(e) {
		afterLoadFkfFile(e.target.result);
	}
	fr.readAsArrayBuffer(file);
}
window.afterLoadFkfFile = function(buffer) {
	log("afterLoadFkfFile");
	
	const fkf = new Int32Array(buffer);
	const vfsLength = fkf[0];
	const kfsLength = fkf[1];
	
	const vfs = [];
	const kfs = [];
	
	let offset = 8;
	{	const view = new DataView(buffer.slice(offset, offset + (vfsLength * 4)));
		for (let i = 0; i < vfsLength; i++) {
			vfs.push(view.getInt32(i * 4, true));
		}
	}
	offset = offset + (vfsLength * 4);
	{	const view = new DataView(buffer.slice(offset, offset + (kfsLength * 4)));
		for (let i = 0; i < kfsLength; i++) {
			kfs.push(view.getInt32(i * 4, true));
		}
	}
	
	Subtitle.video.fs  = vfs;
	Subtitle.video.kfs = kfs;
	afterSetFkf();
}
// 웹샘플에서 필요해서 분리
window.afterSetFkf = function() {
	const funcSince = log("afterSetFkf start");
	Subtitle.video.aegisubSyncs = null
	
	// 키프레임 신뢰 기능 활성화
	document.getElementById("forFrameSync").classList.remove("disabled");
	document.getElementById("checkTrustKeyframe").disabled = false;
	Progress.set("#forFrameSync", 0);
	
	tabs.forEach((tab) => {
		tab.holds.forEach((hold) => {
			hold.refreshKeyframe();
		});
	});
	log("afterSetFkf end", funcSince);
}

window.loadAssFile = async function(text) {
	const currentTab = tabs[tabIndex];
	if (!currentTab || !currentTab.withAss) {
		alert("연동용 자막 파일이 열려있어야 ASS 파일을 읽을 수 있습니다.");
		return;
	}
	if (!Subtitle.video.fs.length) {
		alert("프레임 분석이 끝나야 ASS 파일을 읽을 수 있습니다.");
		return;
	}
	let funcSince = log("loadAssFile start");
	
	// SMI -> ASS 변환 결과
	const originFile = await currentTab.toAss(true);
	funcSince = log("loadAssFile - originFile", funcSince);
	
	// 따로 불러온 ASS 파일
	const targetFile = new AssFile(text);
	funcSince = log("loadAssFile - targetFile", funcSince);
	
	{	// 비교 결과랑 별개로, Aegisub Project Garbage 등을 반영
		if (!currentTab.assFile) {
			currentTab.assFile = new AssFile();
		}
		
		// 스타일/이벤트는 뺐다가 뒤쪽에 다시 추가
		const assStyles = currentTab.assFile.getStyles();
		const assEvents = currentTab.assFile.getEvents();
		currentTab.assFile.parts.length = 1;
		
		targetFile.parts.forEach((part) => {
			switch (part.name) {
				case "Script Info":
				case "V4+ Styles":
				case "Events":
					break;
				default: {
					const origPart = currentTab.assFile.getPart(part.name);
					if (origPart) {
						origPart.format = part.format;
						origPart.body   = part.body;
					} else {
						currentTab.assFile.parts.push(part);
					}
				}
			}
		});
		currentTab.assFile.parts.push(assStyles);
		currentTab.assFile.parts.push(assEvents);
	}
	{
		const targetEvents = targetFile.getEvents().body;
		targetEvents.forEach((t) => {
			t.clearEnds();
			// 싱크 프레임 단위 정규화 우선 진행
			t.oStart = t.Start;
			t.oEnd   = t.End;
			t.optimizeSync();
		});
		
		// 원래의 스크립트 순서를 기준으로, 시간이 겹치는 걸 기준으로 레이어 재부여
		{
			let forLayers = [];
			targetEvents.forEach((item) => {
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
		}
		
		// 시간 순 정렬 돌리고 시작
		targetEvents.sort((a, b) => {
			let cmp = a.start - b.start;
			if (cmp == 0) {
				cmp = a.end - b.end;
			}
			return cmp;
		});
	}
	funcSince = log("loadAssFile - 정렬완료", funcSince);
	
	// 불일치 부분 확인 및 보정
	const appendFile = new AssFile(currentTab.area.querySelector(".tab-ass-appends textarea").value);
	{
		const stylePart = appendFile.getStyles();
		appendFile.parts.length = 0;
		
		// 스타일 이외의 부분은 ASS 파일에서 불러온 값으로 채워줌
		targetFile.parts.forEach((part) => {
			if (part.name == "Script Info") return;
			if (part.name == "Events") return;
			if (part.name == "V4+ Styles") {
				appendFile.parts.push(stylePart);
				return;
			}
			appendFile.parts.push(part);
		});
	}
	funcSince = log("loadAssFile - appendFile", funcSince);
	
	// 홀드 스타일과 ASS 스타일 비교
	const styles = {}; // 아래에서도 필요해짐
	const changedStyles = [];
	{
		// SMI 홀드 기반으로 생성한 스타일
		let part = originFile.getStyles();
		part.body.forEach((style) => {
			styles[style.Name] = style;
		});
		
		// ASS 파일에서 가져온 스타일
		part = targetFile.getStyles();
		
		part.body.forEach((style) => {
			const genStyle = styles[style.Name];
			if (genStyle) {
				for (let j = 0; j < part.format.length; j++) {
					const f = part.format[j];
					if (style[f] != genStyle[f]) {
						changedStyles.push(style);
						break;
					}
				}
			} else {
				changedStyles.push(style);
			}
		});
	}
	funcSince = log("loadAssFile - 스타일 확인 완료", funcSince);
	
	{	// SMI->ASS 변환 결과와 불러온 ASS 비교
		
		// 체크 대상
		// SMI 주석 | ASS
		//  ○      |  × : SMI 기반 생성물 중 삭제해야 하는 것
		//      ○  |  × : 주석 기반 생성물 중 삭제해야 하는 것
		//  ○      |  ○ : SMI와 일치하는 것
		//  △      |  ○ : SMI 기반으로 수정 가능한 것
		//  ×      |  ○ : SMI 기반으로 만들 수 없는 것
		//      ○  |  ○ : 주석 기반 생성물과 일치하는 것
		//  ×  ×  |  ○ : 기존에 없던 스크립트
		
		// ASS에만 있는 부분은 기본적으로 화면 싱크로 간주
		// 같은 홀드로 뺀 음성 대사라면 시간이 겹칠 리 없으니 SMI에서 문제되진 않을 것
		
		const originEvents = [];
		const targetEvents = [];
		const appendEvents = appendFile.getEvents().body;
		originFile.getEvents().body.forEach((event) => {
			if (event.Effect == "jmk") return; // Automation 생성 스크립트 무시
			originEvents.push(event);
		});
		targetFile.getEvents().body.forEach((event) => {
			if (event.Effect == "jmk") return;
			targetEvents.push(event);
		});
		
		targetEvents.forEach((t) => {
			let assText = t.Text.replaceAll("}{", "");
			
			// 뒤쪽에 붙은 군더더기 종료태그 삭제
			while (assText.endsWith("}")) {
				if (assText.endsWith("{}")) {
					// 의도적으로 넣은 것
					break;
				}
				let end = assText.lastIndexOf("{");
				if (end > 0) {
					const tags = assText.substring(end + 1, assText.length - 1).split("\\");
					assText = assText.substring(0, end);
					
					// 끝에 붙은 공통 태그는 앞으로 가져옴
					let frontTag = "";
					for (let j = 0; j < tags.length; j++) {
						const tag = tags[j];
						if (tag.startsWith("fad")
						 || tag.startsWith("pos")
						 || tag.startsWith("mov")
						 || tag.startsWith("clip")
						) {
							frontTag += "\\" + tag;
							tags.splice(j, 1);
							j--;
						}
					}
					
					if (frontTag) {
						// 앞으로 가져온 태그가 있을 경우
						if (assText.startsWith("{\\")) {
							assText = `{${frontTag}` + assText.substring(1);
						} else {
							assText = `{${frontTag}}` + assText;
						}
						// 끄트머리가 공백문자면 태그 없어도 중괄호 필요함
						if (assText.endsWith("　")
						 || assText.endsWith(" ")
						) {
							assText += "{}";
						}
					}
				} else {
					break;
				}
			}
			t.Text = assText;
		});
		
		let oi = 0; let ti = 0;
		let addCount = 0;
		let delCount = 0;
		while (ti < targetEvents.length) {
			const tEvent = targetEvents[ti];
			while ((oi < originEvents.length) && (originEvents[oi].Start < tEvent.Start)) {
				// ASS 출력 제외 대상
				const origin = originEvents[oi].origin;
				if (origin && !origin.origin.skip) {
					origin.origin.skip = true;
				}
				delCount++;
				oi++;
			}
			// 싱크가 일치하는 것들 찾기
			const origins = [];
			const targets = [];
			for (let i = oi; i < originEvents.length; i++) {
				const event = originEvents[i];
				if (event.start != tEvent.start) break;
				if (event.end   != tEvent.end  ) break;
				origins.push(event);
			}
			for (let i = ti; i < targetEvents.length; i++) {
				const event = targetEvents[i];
				if (event.start != tEvent.start) break;
				if (event.end   != tEvent.end  ) break;
				targets.push(event);
			}
			
			// 기존 생성물과 일치하는지 확인
			origins.forEach((o) => {
				if (o.origin) {
					// SMI 기반 생성물
					for (let tj = 0; tj < targets.length; tj++) {
						const t = targets[tj];
						if (o.Style == t.Style && o.Text == t.Text) {
							t.origin = o.origin;
							t.found = o.found = true;
							break;
						}
					}
					if (!o.found) {
						// SMI 기반 생성물에 태그를 추가해 구현 가능한지 확인
						let t = null;
						for (let tj = targets.length - 1; tj >= 0; tj--) {
							if (targets[tj].Style == o.Style) {
								// 스타일이 같은 것 중 마지막 것을 가져옴
								t = targets[tj];
								break;
							}
						}
						if (t) {
							let targetTags = [];
							let targetText = t.Text;
							
							if (targetText.startsWith("{")) {
								const end = targetText.indexOf("}");
								if (end > 0) {
									targetTags = targetText.substring(1, end).split("\\").slice(1);
									targetText = targetText.substring(end + 1);
								}
							}
							
							let attrs = o.origin.text;
							// 원래 있던 추가 ass 태그 삭제 후 비교
							while (attrs.length && attrs[0].ass && !attrs[0].text) {
								attrs = attrs.slice(1);
							}
							while (attrs.length > 1 && attrs[attrs.length - 1].ass && !attrs[attrs.length - 1].text) {
								attrs.length--;
							}
							let originTexts = AssEvent.fromAttrs(attrs);
							if (originTexts.length == 1) {
								// RUBY 태그 등으로 여러 개로 분리됐으면 미지원
								
								let originTags = [];
								let originText = originTexts[0];
								
								if (originText.startsWith("{")) {
									const end = originText.indexOf("}");
									if (end > 0) {
										originTags = originText.substring(1, end).split("\\").slice(1);
										originText = originText.substring(end + 1);
									}
								}
								
								// SMI 기반 생성물 앞뒤에 내용물을 추가해서 구현 가능한지 확인
								// 중간 내용물 추가된 경우까지 고려하는 건 비현실적, 사용자의 의도에 따른 작업이 더 나음
								const index = targetText.indexOf(originText);
								if (index >= 0) {
									let convertable = true;
									for (let ok = 0; ok < originTags.length; ok++) {
										const oTag = originTags[ok];
										let targetHasTag = false;
										for (let tk = 0; tk < targetTags.length; tk++) {
											if (oTag == targetTags[tk]) {
												targetHasTag = true;
												break;
											}
										}
										if (!targetHasTag) {
											// SMI 기반 생성물엔 있는데 결과물엔 없는 태그가 있으면 불가능
											convertable = false;
											break;
										}
									}
									
									if (convertable) {
										// 추가돼야 하는 태그 확인
										const appendTags = [];
										for (let tk = 0; tk < targetTags.length; tk++) {
											const tTag = targetTags[tk];
											let originHasTag = false;
											for (let ok = 0; ok < originTags.length; ok++) {
												if (tTag == originTags[ok]) {
													originHasTag = true;
													break;
												}
											}
											if (!originHasTag) {
												appendTags.push(tTag);
											}
										}
										let prev = "";
										if (appendTags.length) {
											prev = '<FONT ass="{\\' + appendTags.join("\\") + '}' + targetText.substring(0, index) + '"></FONT>\n';
										} else if (index) {
											prev = '<FONT ass="' + targetText.substring(0, index) + '"></FONT>\n';
										}
										let next = "";
										if (targetText.length > (index + originText.length)) {
											next = '\n<FONT ass="' + targetText.substring(index + originText.length) + '"></FONT>';
										}
										
										let originSmi = o.origin.origin.text;
										if (attrs.length < o.origin.text.length) {
											// 비교 전에 제거한 게 있었으면 SMI 재구성
											originSmi = Smi.fromAttrs(attrs).replaceAll("\n", "<br>");
											delCount++;
										}
										o.origin.origin.text = prev + originSmi + next;
										o.origin.origin.skip = false;
										o.found = t.found = true;
										t.origin = o.origin;
										addCount++;
									}
								}
							}
						}
					}
					
				} else {
					// ASS 전용 스크립트
					for (let tj = 0; tj < targets.length; tj++) {
						const t = targets[tj];
						if (t.found) {
							// 이미 매칭된 건 제외
							continue;
						}
						if (o.Style == t.Style && o.Text == t.Text) {
							if (o.comment) {
								// 주석에서 생성된 경우 원형 가져오기
								let assComments = (t.owner = o.owner).assComments;
								if (!assComments) {
									assComments = t.owner.assComments = [];
								}
								assComments.push(o.comment);
							} else {
								// ASS 에디터 생성물인 경우
							}
							t.found = o.found = true;
							break;
						}
					}
				}
				if (!o.found) {
					// SMI->ASS 변환 제외 필요
					if (o.origin) {
						o.origin.origin.skip = true;
					}
					delCount++;
				}
			});
			targets.forEach((t) => {
				if (!t.found) {
					// 기존에 없던 ASS 스크립트 카운트
					addCount++;
				}
				if (!t.origin && !t.owner) {
					// SMI 기반 생성물이 아닐 경우
					appendEvents.push(t);
				}
			});
			
			oi += origins.length;
			ti += targets.length;
		}
		while (oi < originEvents.length) {
			// ASS 출력 제외 대상
			originEvents[oi].skip = true;
			delCount++;
			oi++;
		}
		originEvents.forEach((event) => {
			// 주석 기반 생성물 중 삭제 대상 확인
			if (event.origin) {
				// SMI 기반 생성물
				return;
			}
		});
		
		funcSince = log("loadAssFile - 비교 완료", funcSince);
		
		if (changedStyles.length + addCount + delCount > 0) {
			let msg = `스타일 수정 내역이 ${ changedStyles.length }건 있습니다. 적용하시겠습니까?`;
			if (addCount + delCount) {
				let countMsg = [];
				if (addCount) countMsg.push(`추가 ${addCount}건`);
				if (delCount) countMsg.push(`삭제 ${delCount}건`);
				msg = `스크립트/태그 ${ countMsg.join(", ") }이 있습니다. 적용하시겠습니까?\n`
				    + "자막에 맞는 동영상 파일이 열려있어야 정상적인 결과를 얻을 수 있습니다.\n\n"
				    + "수정되지 않은 부분에도 레이어 재계산 등이 있을 수 있습니다.";
			}
			confirm(msg, () => {
				const funcSince = log("수정 내역 적용 start");
				
				if (changedStyles.length) {
					const stylePart = appendFile.getStyles();
					
					changedStyles.forEach((style) => {
						const genStyle = styles[style.Name];
						if (genStyle) {
							// 기존 스타일 가져오기
							const styleName = (style.Name == "Default") ? "메인" : style.Name;
							let holdStyle = null;
							for (let h = 0; h < currentTab.holds.length; h++) {
								const hold = currentTab.holds[h];
								if (hold.name == styleName) {
									holdStyle = JSON.parse(JSON.stringify(hold.style));
									break;
								}
							}
							if (holdStyle) {
								// 홀드 스타일 수정
								// output은 유지
								SmiFile.fromAssStyle(style, holdStyle);
								
								// 해당 홀드 스타일 적용
								// 같은 이름의 홀드가 여러 개일 수 있음
								currentTab.holds.forEach((hold) => {
									if (hold.name == styleName) {
										hold.setStyle(holdStyle);
										const selectFollow = hold.styleArea.querySelector("select[name=followStyle]");
										if (selectFollow.value) {
											// 자체 스타일로 자동 전환
											selectFollow.value = "";
											selectFollow.dispatchEvent(new Event("change", { bubbles: true }));
										}
									}
								});
								
							} else {
								// 비홀드 스타일 수정
								for (let j = 0; j < stylePart.body.length; j++) {
									const extendStyle = stylePart.body[j];
									if (extendStyle.Name == styleName) {
										stylePart.body[j] = style;
									}
								}
							}
						} else {
							stylePart.body.push(style);
						}
					});
				}
				const appendWithoutEvents = new AssFile(" ");
				appendFile.parts.forEach((part) => {
					if (part.name == "Events") return;
					appendWithoutEvents.parts.push(part);
				});
				currentTab.area.querySelector(".tab-ass-appends textarea").value = appendWithoutEvents.toText();
				
				if (addCount + delCount) {
					// 스크립트는 홀드별로 분할해서 넣어야 함
					const holds = currentTab.holds;
					holds.forEach((hold) => {
						hold.ass = [];
					});
					
					const appendEvents = appendFile.getEvents();
					const list = appendEvents.body;
					const appends = [];
					
					// 뒤쪽 싱크를 먼저 작업해야 span이 잘 생성됨
					list.sort((a, b) => {
						let result = b.start - a.start;
						if (result == 0) {
							// 시작 싱크가 같으면 먼저 끝나는 것부터
							result = a.end - b.end;
						}
						return result;
					});
					
					// 기존 SMI 홀드에 span 형태로 끼워넣을 수 있는지 확인
					ti = 0;
					while (ti < list.length) {
						let targets = [];
						const styles = [];
						
						let fromAssEditor = false;
						
						// target 싱크 그룹화
						const tEvent = list[ti];
						for (let i = ti; i < list.length; i++) {
							const event = list[i];
							if (event.start != tEvent.start) break;
							if (event.end   != tEvent.end  ) break;
							targets.push(event);
							
							const style = event.Style;
							if (styles.indexOf(style) < 0) {
								styles.push(style);
							}
							
							if (event.found) {
								fromAssEditor = true;
							}
						}
						
						const start = tEvent.start;
						const end = tEvent.end;
						let importSet = null;
						
						for (let s = 0; !fromAssEditor && s < styles.length; s++) {
							const style = (styles[s] == "Default") ? "메인" : styles[s];
							
							// style 기준으로 홀드 찾기
							currentTab.holds.forEach((hold, h) => {
								let canImport = hold.smiFile; // ASS 출력 제외 홀드에는 넣을 수 없음
								if (!canImport) return;
								
								const body = hold.smiFile.body;
								let replaceFrom = -1;
								let replaceTo = -1;
								let fromEmpty = true;
								let toEmpty = true;
								let fromSmi = false;
								
								{
									let i = 0;
									for (; i < body.length; i++) {
										// SMI 싱크 그대로 쓰지 않고, 프레임 시간 가져와서 비교
										let sync = Subtitle.findSync(body[i].start);
										if (sync < start) {
											continue;
										}
										
										if (start < sync) {
											// 중간 싱크를 생성해야 함
											if (i == 0 || (body[i-1].isEmpty() && !body[i-1].assComments)) {
												// 공백에서 시작
												replaceFrom = i;
												fromEmpty = true;
												
											} else {
												// 공백 아니면 겹칠 수 없음
												canImport = false;
												break;
											}
											
										} else {
											// 시작 싱크가 SMI 싱크와 일치
											replaceFrom = i;
											fromEmpty = false;
											fromSmi = true;
										}
										
										for (; i < body.length; i++) {
											sync = Subtitle.findSync(body[i].start);
											if (sync < end) {
												continue;
											}
											
											if (end < sync) {
												// 중간 싱크를 생성해야 함
												if (i == 0 || (body[i-1].isEmpty() && !body[i-1].assComments)) {
													// 공백에서 종료
													replaceTo = i;
													toEmpty = true;
													
												} else {
													// 공백 아니면 겹칠 수 없음
													canImport = false;
												}
											} else {
												// 종료 싱크가 SMI 싱크와 일치
												replaceTo = i;
												toEmpty = false;
											}
											break;
										}
										break;
									}
									if (i == body.length) {
										// 홀드 내용물 전체보다 더 뒤쪽
										if (i == 0 || (body[i-1].isEmpty() && !body[i-1].assComments)) {
											if (replaceFrom < 0) {
												replaceFrom = i;
											}
											replaceTo = i;
											
										} else {
											canImport = false;
										}
									}
								}
								if (!canImport) {
									return;
								}
								
								// 공백이 아닌 것도 분할해서 추가할 순 있겠지만, 연관된 것들 span 조정해야 함
								// 여기까지 가면 ASS 에디터의 의미도 더 퇴색됨
								
								// 우선순위 판단
								let point = 0;
								if (!fromEmpty) point += 1; // SMI 싱크 그대로 사용
								if (!toEmpty  ) point += 1; // SMI 싱크 그대로 사용
								if (hold.name == style) {
									point += 4; // 이름 동일
								} else if (style.startsWith(hold.name)) {
									point += 3; // 이름 포함
								}
								
								if (point < 2) {
									// 홀드명이 안 맞으면, 싱크도 앞뒤 모두 일치하는 게 아니면 넣지 않음
									return;
								}
								if (h == 0 && point < 4) {
									// 메인 홀드에는 Default 스타일 없으면 넣지 않음
									return;
								}
								
								if (importSet && importSet.point > point) {
									// 기존에 찾은 게 더 점수가 높음
									return;
								}
								
								importSet = {
										hold: hold
									,	replaceFrom: replaceFrom
									,	replaceTo: replaceTo
									,	fromEmpty: fromEmpty
									,	toEmpty: toEmpty
									,	fromSmi: fromSmi
									,	point: point
									,	isDefault: (h == 0)
								};
							});
						}
						
						if (importSet) {
							const body = importSet.hold.smiFile.body;
							const replaceFrom = importSet.replaceFrom;
							const replaceTo   = importSet.replaceTo;
							const fromEmpty   = importSet.fromEmpty;
							const toEmpty     = importSet.toEmpty;
							const fromSmi     = importSet.fromSmi;
							
							let smi = body[replaceFrom];
							
							const bodySkipped = body.slice(replaceFrom, replaceTo);
							const bodyEnd = body.slice(replaceTo);
							body.length = replaceFrom;
							
							if (fromEmpty) {
								// 공백 싱크 추가
								let syncType = SyncType.frame;
								if (fromSmi && smi) {
									syncType = smi.syncType;
									
								} else if (importSet.isDefault) {
									syncType = SyncType.normal;
									for (let i = 0; i < targets.length; i++) {
										const item = targets[i];
										if (item.Text.startsWith("{}")) {
											// 과거에 {} 붙여서 화면싱크 체크하는 트릭 사용함
											syncType = SyncType.frame;
											break;
										}
									}
								}
								body.push(smi = new Smi(start, syncType, ""));
							}
							body.push(...bodySkipped);
							
							{
								// 종료 싱크 추가 필요
								let syncType = SyncType.frame;
								if (fromSmi && smi) {
									syncType = smi.syncType;
									
								} else if (importSet.isDefault) {
									syncType = SyncType.normal;
									for (let i = 0; i < targets.length; i++) {
										const item = targets[i];
										if (item.Text.endsWith("{}")) {
											// 과거에 {} 붙여서 화면싱크 체크하는 트릭 사용함
											syncType = SyncType.frame;
											break;
										}
									}
								}
								if (toEmpty) {
									body.push(new Smi(end, syncType, "&nbsp;"));
									
								} else if (syncType == SyncType.frame && bodyEnd.length) {
									// 종료태그는 이미 일반 싱크로 추가됐을 수도 있음
									bodyEnd[0].syncType = SyncType.frame;
								}
							}
							body.push(...bodyEnd);
							
							if (smi.assComments) {
								// 원본 주석 무시
								smi.originAssComment = null;
							} else {
								smi.assComments = [];
							}
							targets.forEach((item) => {
								// 싱크 겹치도록 넣어줌
								let span = replaceTo - replaceFrom;
								if (fromEmpty) span++;
								smi.assComments.push([item.Layer, "", (span == 1 ? "" : span), item.Style, item.Text].join(","));
							});
							
						} else {
							// SMI 홀드에 넣을 수 없는, ASS 전용 스크립트
							appends.push(...targets);
						}
						
						ti += targets.length;
					}
					
					// 홀드 SMI 재구성
					currentTab.holds.forEach((hold) => {
						if (!hold.smiFile) return;
						
						hold.smiFile.body.forEach((smi) => {
							if (typeof smi.origin == "string") {
								smi.text = smi.origin;
							}
							if (smi.originAssComment) {
								// 주석 원형 재활용
								if (smi.text) {
									smi.text = smi.originAssComment + "\n" + smi.text;
								} else {
									smi.text = smi.originAssComment;
								}
								
							} else if (smi.assComments) {
								// 주석 새로 생성
								// 레이어 순 정렬
								smi.assComments.sort((a, b) => {
									return Number(a.split(",")[0]) - Number(b.split(",")[0]);
								});
								let comment = "<!-- ASS\n" + smi.assComments.join("\n");
								if (smi.skip) {
									comment += "\nEND"
								}
								comment += "\n-->";
								
								if (smi.text) {
									smi.text = comment + "\n" + smi.text;
								} else {
									smi.text = comment;
								}
								
							} else if (smi.skip) {
								// ASS 출력 없음
								if (smi.text) {
									smi.text = "<!-- ASS X -->\n" + smi.text;
								} else {
									smi.text = "<!-- ASS X -->";
								}
							}
						});
						
						let cursor = hold.getCursor()[0];
						let cursorSync = 0;
						const holdText = hold.getValue();
						if (holdText) {
							for (let i = holdText.substring(0, cursor).split("\n").length - 1; i > 0; i--) {
								const line = hold.lines[i];
								if (line.TYPE) {
									cursorSync = line.SYNC;
									break;
								}
							}
						}
						
						hold.setValue(hold.smiFile.toText());
						hold.render();
						
						cursor = 0;
						for (let i = 0; i < hold.lines.length; i++) {
							const line = hold.lines[i];
							cursor += line.TEXT.length + 1;
							if (line.TYPE && (line.SYNC >= cursorSync)) {
								break;
							}
						}
						
						hold.setCursor(cursor);
						if (hold.scrollToCursor) hold.scrollToCursor();
					});
					
					// SMI 에디터에 넣지 못한 내용물
					appendEvents.body = appends;
					
					// ASS 전용 스크립트의 기본값은 화면 싱크
					
					// 일반 싱크인 것들 예외 처리
					const normalSyncs = [];
					currentTab.holds.forEach((hold) => {
						hold.lines.forEach((line) => {
							if (line.TYPE == TYPE.BASIC) {
								normalSyncs.push(line.SYNC);
							}
						});
					});
					normalSyncs.sort((a, b) => {
						return a - b;
					});
					
					// 기존 ASS 에디터의 화면 싱크
					const frameSyncs = currentTab.assHold.assEditor.getFrameSyncs();
					
					// ASS 전용 스크립트에서 일반 싱크 제외하고 화면 싱크로 할당
					appendEvents.body.forEach((event) => {
						if (Subtitle.findSync(event.start, normalSyncs, false) == null) frameSyncs.push(event.start);
						if (Subtitle.findSync(event.end  , normalSyncs, false) == null) frameSyncs.push(event.end  );
					});
					frameSyncs.sort((a, b) => {
						return a - b;
					});
					
					currentTab.assHold.assEditor.setEvents(appendEvents.body, frameSyncs);
				}
				
				log("수정 내역 적용 end", funcSince);
			});
		} else {
			let msg = "ASS 자막에 특별한 수정사항이 없습니다.\n추가 정보 부분만 검토합니다.";
			confirm(msg, () => {
				const funcSince = log("추가 정보 검토 start");
				
				const appendWithoutEvents = new AssFile(" ");
				appendFile.parts.forEach((part) => {
					if (part.name == "Events") return;
					appendWithoutEvents.parts.push(part);
				});
				currentTab.area.querySelector(".tab-ass-appends textarea").value = appendWithoutEvents.toText();
				
				log("추가 정보 검토 end", funcSince);
			});
		}
	}
}
// C#과 연관 없지만 기능이 ASS 전용 스크립트 처리와 비슷해서 이쪽에 구현
window.splitHold = function(tab, styleName) {
	const funcSince = log("splitHold start");
	
	let holdName = styleName;
	if (holdName == "Default") {
		holdName = "Default1";
	}
	
	// 홀드에 적용할 스타일 찾기
	let style = Subtitle.DefaultStyle;
	tab.holds.forEach((hold) => {
		if (hold.name == styleName) {
			style = JSON.parse(JSON.stringify(hold.style));
		}
	});
	if (style == Subtitle.DefaultStyle) {
		// ASS 추가 스크립트에서 찾기
		const appendFile = new AssFile(tab.area.querySelector(".tab-ass-appends textarea").value);
		const styles = appendFile.getStyles();
		for (let i = 0; i < styles.body.length; i++) {
			if (styles.body[i].Name == styleName) {
				const assStyle = styles.body[i];
				const arrStyle = [];
				arrStyle.push(assStyle.Fontname);
				arrStyle.push(assStyle.Fontsize);
				arrStyle.push(assStyle.PrimaryColour  );
				arrStyle.push(assStyle.SecondaryColour);
				arrStyle.push(assStyle.OutlineColour  );
				arrStyle.push(assStyle.BackColour     );
				arrStyle.push(assStyle.Bold       );
				arrStyle.push(assStyle.Italic     );
				arrStyle.push(assStyle.Underline  );
				arrStyle.push(assStyle.StrikeOut  );
				arrStyle.push(assStyle.ScaleX     );
				arrStyle.push(assStyle.ScaleY     );
				arrStyle.push(assStyle.Spacing    );
				arrStyle.push(assStyle.Angle      );
				arrStyle.push(assStyle.BorderStyle);
				arrStyle.push(assStyle.Outline    );
				arrStyle.push(assStyle.Shadow     );
				arrStyle.push(assStyle.Alignment  );
				arrStyle.push(assStyle.MarginL    );
				arrStyle.push(assStyle.MarginR    );
				arrStyle.push(assStyle.MarginV    );
				style = SmiFile.parseStyle(arrStyle.join(","));
				
				const next = styles.body.slice(i + 1);
				styles.body.length = i;
				styles.body.push(...next);
				break;
			}
		}
		tab.area.querySelector(".tab-ass-appends textarea").value = appendFile.toText();
	}
	if (style == Subtitle.DefaultStyle) {
		// 못 찾았을 경우
		style = JSON.parse(JSON.stringify(style));
		style.Fontname = "";
	}
	
	const hold = tab.addHold({
			name: holdName
		,	text: ""
		,	pos: 1
		,	style: style
	});
	const body = [];
	
	const frameSyncs = tab.assHold.assEditor.getFrameSyncs();
	const list = tab.assHold.assEditor.toEvents();
	const appends = [];
	
	// 신규 홀드이므로 SMI 내용물은 전무함. ASS 기반으로 필요한 모든 싱크를 생성하고 시작
	const syncs = [];
	list.forEach((event) => {
		if (event.Style == styleName
		 || event.Style.startsWith(styleName)
		 || styleName.startsWith(event.Style)
		) {
			if (syncs.indexOf(event.start) < 0) {
				syncs.push(event.start);
			}
			if (syncs.indexOf(event.end) < 0) {
				syncs.push(event.end);
			}
		}
	});
	syncs.sort((a, b) => {
		return a - b;
	});
	
	syncs.forEach((start) => {
		body.push(new Smi(start, (Subtitle.findSync(start, frameSyncs, false) ? SyncType.frame : SyncType.normal), ""));
	});
	
	let ti = 0;
	while (ti < list.length) {
		let targets = [];
		let hasStyle = false;
		
		// target 싱크 그룹화
		const tEvent = list[ti];
		for (let i = ti; i < list.length; i++) {
			const event = list[i];
			if (event.start != tEvent.start) break;
			if (event.end   != tEvent.end  ) break;
			targets.push(event);
			
			if (event.Style == styleName
			 || event.Style.startsWith(styleName)
			 || styleName.startsWith(event.Style)
			) {
				hasStyle = true;
			}
		}
		
		const start = tEvent.start;
		const end = tEvent.end;
		let importSet = null;
		
		// 스타일 겹치는 것만 진행
		if (hasStyle) {
			let replaceFrom = -1;
			let replaceTo = -1;
			
			{
				let i = 0;
				for (; i < body.length; i++) {
					let sync = body[i].start;
					if (sync == start) {
						replaceFrom = i;
						
						for (; i < body.length; i++) {
							sync = body[i].start;
							if (sync == end) {
								replaceTo = i;
								break;
							}
						}
						break;
					}
				}
			}
			importSet = {
					hold: hold
				,	replaceFrom: replaceFrom
				,	span: replaceTo - replaceFrom
			};
		}
		
		if (importSet) {
			const span = (importSet.span == 1 ? "" : importSet.span);
			const smi = body[importSet.replaceFrom];
			if (!smi.assComments) {
				smi.assComments = [];
			}
			targets.forEach((item) => {
				// 싱크 겹치도록 넣어줌
				smi.assComments.push([item.Layer, "", span, item.Style, item.Text].join(","));
			});
			
		} else {
			// SMI 홀드에 넣을 수 없는, ASS 전용 스크립트
			appends.push(...targets);
		}
		
		ti += targets.length;
	}
	
	// 홀드 SMI 재구성
	{
		body.forEach((smi) => {
			if (smi.assComments) {
				smi.assComments.sort((a, b) => {
					return Number(a.split(",")[0]) - Number(b.split(",")[0]);
				});
				smi.text = `<!-- ASS\n${ smi.assComments.join("\n") }\n-->`;
				
			} else {
				smi.text = "&nbsp;";
			}
		});
		
		const smiFile = new SmiFile();
		smiFile.body = body;
		hold.setValue(smiFile.toText());
		hold.setCursor(0);
		if (hold.scrollToCursor) hold.scrollToCursor();
		hold.render();
	}
	
	tab.assHold.assEditor.setEvents(appends, tab.assHold.assEditor.getFrameSyncs());
	
	log("splitHold end", funcSince);
}

// 종료 전 C# 쪽에서 호출
window.beforeExit = function() {
	let saved = true;
	for (let i = 0; i < tabs.length; i++) {
		for (let j = 0; j < tabs[i].holds.length; j++) {
			const hold = tabs[i].holds[j];
			if (hold.saved != hold.getValue()) {
				saved = false;
				break;
			}
		}
		if (!saved) break;
	}
	if (saved) {
		doExit(); // 그냥 꺼지는 게 맞는 것 같음
	} else {
		confirm("저장되지 않은 파일이 있습니다.\n종료하시겠습니까?", doExit);
	}
}
window.doExit = function() {
	saveSetting(); // 창 위치 최신값으로 저장
	binder.doExit(
			setting.player.window.use
		,	setting.player.control[setting.player.control.dll].withExit
	);
}

window.srt2smi = function(text) {
	const funcSince = log("srt2smi start");
	const result = new SmiFile().fromSyncs(new SrtFile(text).toSyncs()).toText();
	log("srt2smi end", funcSince);
	return result;
}

/**
 * frameSyncOnly: 화면 싱크만 맞춰주기
 * add: 과거 반프레임 보정치 안 넣었던 것들을 위해 추가
 * ... 아마도 나만 쓸 기능 같아서 기본 설정엔 안 넣음
 * 
 * ASS 역변환 기능 사용자에겐 필수인가?
 * ... 새 자막이 아닌 기존 자막에 대해서만 필요함
 */
window.fitSyncsToFrame = function(frameSyncOnly=false, add=0) {
	if (!Subtitle.video.fs.length) {
		return;
	}
	
	if (!tabs.length) return;
	if (SmiEditor.selected) {
		const cursor = SmiEditor.selected.getCursor();
		if (cursor[0] != cursor[1]) {
			// 블록지정 영역이 있을 경우 해당 홀드만 진행
			SmiEditor.selected.fitSyncsToFrame();
			return;
		}
	}
	
	const holds = tabs[tabIndex].holds;
	
	holds.forEach((hold) => {
		hold.fitSyncsToFrame(frameSyncOnly, add);
	});
	tabs[tabIndex].assHold.fitSyncsToFrame();
}
SmiEditor.prototype._fitSyncsToFrame = SmiEditor.prototype.fitSyncsToFrame;
SmiEditor.prototype.fitSyncsToFrame = function(frameSyncOnly=false, add=0) {
	if (this.isAssHold) {
		this.assEditor.syncs.forEach((item) => {
			let sync = Subtitle.findSync(Number(item.inputStart.value) + add);
			if (sync != null) item.inputStart.value = (sync == 0 ? 1 : sync);
			sync = Subtitle.findSync(Number(item.inputEnd.value) + add);
			if (sync != null) item.inputEnd.value = (sync == 0 ? 1 : sync);
		});
		this.assEditor.update();
	} else {
		this._fitSyncsToFrame(frameSyncOnly, add);
	}
}

//포커스 요청 기준 재정의
SmiEditor.focusRequired = function() {
	const editor = SmiEditor.selected;
	if (editor && !editor.hasFocus()) {
		if (editor.area.classList.contains("style")) {
			// 스타일 편집 중일 때 포커스 이동 방지
		} else if (editor.area.classList.contains("ass")) {
			// ASS 편집 중일 때 포커스 이동 방지
		} else {
			return true;
		}
	}
	return false;
}

window.generateSmiFromAss = function(keepHoldsAss=true) {
	const origins = [];
	
	const tab = tabs[tabIndex];
	if (!tab) {
		return;
	}
	const funcSince = log("generateSmiFromAss start");
	
	// 현재 선택된 홀드 기준
	const origin = SmiEditor.selected.getText(true);
	if (origin.selection[0] != origin.selection[1]) {
		// 선택 범위만 작업
		origin.hold = SmiEditor.selected;
		origin.lines = SmiEditor.selected.lines;
		
		origin.start = origin.text.substring(0, origin.selection[0]).split("\n").length - 1;
		origin.end   = origin.text.substring(0, origin.selection[1]).split("\n").length;
		
		const lines = origin.lines.slice(origin.start, origin.end);
		for (let i = 0; i < lines.length; i++) {
			lines[i] = lines[i].TEXT;
		}
		origin.smiFile = new Subtitle.SmiFile(lines.join("\n"));
		
		origins.push(origin);
		
	} else {
		// 전체 작업
		const holds = tab.holds.slice(0);
		
		holds.forEach((hold) => {
			const origin = hold.getText(true);
			origin.hold = hold;
			origin.lines = hold.lines;
			
			origin.start = 0;
			origin.end = origin.text.split("\n").length;
			
			const lines = origin.lines.slice(origin.start, origin.end);
			for (let i = 0; i < lines.length; i++) {
				lines[i] = lines[i].TEXT;
			}
			origin.smiFile = new Subtitle.SmiFile(lines.join("\n"));
			
			origins.push(origin);
		});
	}
	
	origins.forEach((origin) => {
		const newLines = origin.text.split("\n");
		
		const keepHoldAss = (origin.hold.name == "메인") ? false : keepHoldsAss;
		
		origin.smiFile.body.forEach((item) => {
			const itemText = item.text.replaceAll("\t", "\n"); // 스크립트 내의 탭문자는 줄바꿈과 동일시함
			if (!itemText.startsWith("<!-- ASS\n")) return;
			
			const commentEnd = itemText.indexOf("\n-->");
			if (commentEnd < 0) return;
			
			if (itemText.indexOf("\nEND\n-->") > 0) {
				// 원래 SMI 무시하는 거였으면 건너뛰기
				return;
			}
			
			if (itemText.substring(commentEnd + 4).trim()) {
				// 원래 SMI 내용물 있었으면 건너뛰기
				return;
			}
			
			const assComment = itemText.substring(9, commentEnd);
			const assTexts = assComment.split("\n");
			const texts = [];
			let keepAss = keepHoldAss;
			let isPure = (assTexts.length == 1); // 한 싱크에 ASS 스크립트 하나면 순수하게 SMI로 구현될 가능성 있음
			let skipCount = 0;
			assTexts.forEach((assText) => {
				if (!isPure) {
					// 마지막 하나 빼고 무시당했으면 순수 SMI 구현 가능성 있음
					isPure = (assTexts.length - skipCount == 1);
				}
				let ass = assText.split(",");
				
				let style = null;
				let text = "";
				
				if (isFinite(ass[0])) {
					let type = null;
					
					if (ass.length >= 5) {
						if (ass[1] == "") { // span 형식
							type = "span";
							if (ass[2] == "") {
								// [Layer, -, -, Style, Text]
								style = ass[3];
								text = ass.slice(4).join(",");
								
							} else if (isFinite(ass[2])) {
								// [Layer, -, span, Style, Text]
								isPure = false; // span 있으면 SMI만으로 구현 못 함
								style = ass[3];
								text = ass.slice(4).join(",");
								
							} else if (ass[3].endsWith(")")) {
								let ass2 = ass[2].split("(");
								let ass3 = ass[3].split(")");
								if (ass2.length == 2
								 && isFinite(ass2[0])
								 && isFinite(ass2[1])
								 && isFinite(ass3[0])
								) {
									// [Layer, -, span(add, add), Style, Text]
									isPure = false; // span 있으면 SMI만으로 구현 못 함
									style = ass[4];
									text = ass.slice(5).join(",");
								}
							}
						} else if (isFinite(ass[1])) { // add 형식
							type = "add";
							isPure = false; // add 있으면 SMI만으로 구현 못 함
							style = ass[3];
							text = ass.slice(4).join(",");
						}
					}
					if (!type) {
						// 싱크 변형 없이 스타일이 나오는 형식
						// [Layer, Style, Text]
						style = ass[1];
						text = ass.slice(2).join(",");
					}
				} else {
					// 텍스트만 입력
					text = ass.join(",");
				}
				
				let correctStyle = origin.hold.name;
				if (correctStyle == "메인") correctStyle = "Default";
				if (style && style != correctStyle) {
					// 스타일이 맞을 때만 홀드 텍스트로 꺼냄
					isPure = false;
					skipCount++;
					return;
				}
				
				// 문자열이 아닌 배경색 용도
				if (text.indexOf("■") >= 0) {
					text = text.replaceAll("■", " ");
					isPure = false;
					skipCount++;
				}
				if (text.indexOf("●") >= 0) {
					text = text.replaceAll("●", " ");
					isPure = false;
					skipCount++;
				}
				if (isPure) {
					// 순수 SMI로 구현 가능한지 확인
					if (text.startsWith("{}")) text = text.substring(2);
					if (text.endsWith("{}")) text = text.substring(0, text.length - 2);
					if (text.indexOf("{", 1) > 0) {
						// 맨 앞 말고도 태그가 있으면 SMI로 구현 불가
						// TODO: 줄표에 따른 fscx 정도는 없애는 것도? - 태그로 공백문자만 감싼 경우 걸러내기?
						//       중간 태그 없애기 성공한다면 SMI 역변환 가능 상태로 남겨서 아래 로직을 태울 것
						isPure = false;
					}
				}
				
				if (isPure) {
					if (text.indexOf("{") == 0) {
						// ASS 태그로 시작할 경우
						const tagEnd = text.indexOf("}");
						if (tagEnd > 0) {
							const tags = text.substring(0, tagEnd).split("\\");
							let smiText = text.substring(tagEnd + 1);
							let smiCount = 0;
							let smiAttr = new Attr(null, smiText);
							let assTags = [];
							
							// 0번은 실제 태그 시작 전임
							for (let t = 1; t < tags.length; t++) {
								const tag = tags[t];
								if (tag.startsWith("t(")) {
									// \t 태그 끝날 때까지 ass 태그로 처리
									for (; t < tags.length; t++) {
										assTags.push(tags[t]);
										if (tags[t].indexOf(")") >= 0) {
											break;
										}
									}
								} else if (tag.startsWith("c&H")) {
									// 색상
									if (tag.length == 10) {
										smiAttr.fc = "#" + tag[7] + tag[8] + tag[5] + tag[6] + tag[3] + tag[4];
										smiCount++;
									} else if (tag.length == 12) { // 투명도 같이 쓴 경우
										smiAttr.fc = "#" + tag[9] + tag[10] + tag[7] + tag[8] + tag[5] + tag[6];
										smiCount++;
									}
								} else if (tag.startsWith("i") && tag.length > 1 && tag[1] == "1") {
									// 기울임 - 여기선 닫는 태그는 고려할 필요 없음
									smiAttr.i = true;
									smiCount++;
									
								} else if (tag.startsWith("u") && tag.length > 1 && tag[1] == "1") {
									// 밑줄
									smiAttr.u = true;
									smiCount++;
									
								} else if (tag.startsWith("s") && tag.length > 1 && tag[1] == "1") {
									// 취소선
									smiAttr.s = true;
									smiCount++;
									
								} else {
									assTags.push(tag);
								}
							}
							if (smiCount) {
								smiText = Smi.fromAttrs([smiAttr]);
							}
							if (assTags.length) {
								text = '<FONT ass="{\\' + assTags.join("\\") + '}"></FONT>\n' + smiText;
							} else {
								text = smiText;
							}
						}
					} else {
						// ASS 태그가 아예 없음
						keepAss = false;
					}
				} else {
					text = htmlToText(text.replaceAll("{", "<a ").replaceAll("}", ">"));
				}
				if (!text.trim()) {
					return;
				}
				texts.push(...text.split("\\N"));
			});
			if (!texts.length) return;
			
			let smiText = texts.join(texts.length > 2 ? "<br>\n" : "<br>");
			while (smiText.indexOf("<br>\n<br>") > 0) { // ASS에서 의도적으로 줄바꿈 반복한 경우가 있음
				smiText = smiText.replaceAll("<br>\n<br>", "<br>");
			}
			if (keepAss) {
				// SMI로 구현 성공했어도 ASS 원형을 유지
				// 완전히 변환해보니 ASS 스크립트 유지한 채로 SMI 결과물을 함부로 수정하기 힘들어짐
				smiText = `<!-- ASS\n${ assComment }\nEND\n-->\n` + smiText;
				
			} else {
				if (isPure) { // 순수 SMI만으로 구현 가능
					if (assTexts.length > 1) {
						// SMI로 구현 성공했지만 건너뛴 추가 스크립트가 있었을 경우
						smiText = `<!-- ASS\n${ assTexts.slice(0, assTexts.length - 1).join("\n") }\n-->\n` + smiText;
					}
				} else {
					smiText = `<!-- ASS\n${ assComment }\nEND\n-->\n` + smiText;
				}
			}
			item.text = smiText;
		});
		const lines = origin.smiFile.toText().split("\n");
		const nexts = newLines.slice(origin.end);
		newLines.length = origin.start;
		newLines.push(...lines);
		newLines.push(...nexts);
		
		const cursor = 0;
		origin.hold.remember();
		origin.hold.setText(newLines.join("\n"), [cursor]);
	});
	
	log("generateSmiFromAss end", funcSince);
}

// SmiEditor 팝업 재정의
SmiEditor.Finder._open = SmiEditor.Finder.open;
SmiEditor.Finder.open = function(isReplace=false) {
	this._open(isReplace);
	const ratio = (DPI ? DPI : 1) * setting.size;
	const w = 440 * ratio;
	const h = 220 * ratio;
	const x = Math.ceil((setting.window.x + (setting.window.width  / 2)) - (w / 2));
	const y = Math.ceil((setting.window.y + (setting.window.height / 2)) - (h / 2));
	binder.moveWindow("finder", x, y, w, h, false);
};
SmiEditor.Finder._onloadFind = SmiEditor.Finder.onloadFind;
SmiEditor.Finder.onloadFind = function(isReplace) {
	if (setting && setting.size && setting.color) {
		if (this.window.setSize) {
			this.window.setSize(setting.size);
			this.window.setColor(setting.color);
		} else if (this.window.iframe
		        && this.window.iframe.contentWindow
		        && this.window.iframe.contentWindow.setSize) {
			this.window.iframe.contentWindow.setSize(setting.size);
			this.window.iframe.contentWindow.setColor(setting.color);
		}
	}
	this._onloadFind(isReplace);
};

SmiEditor.Viewer._open = SmiEditor.Viewer.open;
SmiEditor.Viewer.open = function() {
	this._open();
	this.moveWindowToSetting();
	return this.window;
}
SmiEditor.Viewer.moveWindowToSetting = function() {
	// C# 창은 window.moveTo 같은 걸로 못 움직임. 네이티브로 해야 함
	binder.moveWindow("viewer"
			, setting.viewer.window.x
			, setting.viewer.window.y
			, setting.viewer.window.width
			, setting.viewer.window.height
			, true);
}

SmiEditor.Addon = {
		windows: {}
	,	open: function(name, target="addon", x=-1, y=-1, w=-1, h=-1) {
			binder.setAfterInitAddon("");
			const url = (name.substring(0, 4) == "http") ? name : `addon/${ name.replaceAll("..", "").replaceAll(":", "") }.html`;
			this.windows[target] = window.open(url, target, "scrollbars=no,location=no,width=1,height=1");
			setTimeout(() => { // 웹버전에서 딜레이 안 주면 위치를 못 잡는 경우가 있음
				if (isFinite(x) && x >= 0
				 && isFinite(y) && y >= 0
				 && isFinite(w) && w >= 0
				 && isFinite(h) && h >= 0) {
					// 창 위치를 명시해 준 경우
					binder.moveWindow(target, x, y, w, h, true);
				} else {
					SmiEditor.Addon.moveWindowToSetting(target);
				}
			}, 1);
			binder.focus(target);
		}
	,	openExtSubmit: function(method, url, values) {
			this.ext = {
					method: method
				,	url: url
				,	values: values
			}
			this.windows.addon = window.open("addon/ExtSubmit.html", "addon", "scrollbars=no,location=no,width=1,height=1");
			setTimeout(() => {
				SmiEditor.Addon.moveWindowToSetting("addon");
			}, 1);
			binder.focus("addon");
		}
	,	openExt: async function(url, afterInit) {
			await binder.setAfterInitAddon(afterInit);
			this.windows.addon = window.open(url, "addon", "location=no,width=1,height=1");
			setTimeout(() => {
				SmiEditor.Addon.moveWindowToSetting("addon");
			}, 1);
			binder.focus("addon");
		}
	,	onloadExtSubmit: function() {
			let w = this.windows.addon;
			if (w.iframe) {
				w = w.iframe.contentWindow;
			}
			w.submit(this.ext.method, this.ext.url, this.ext.values);
		}
	,	moveWindowToSetting: function(target) {
			// 플레이어 창 위에
			const margin = 40 * DPI;
			const targets = [];
			if (target) {
				targets.push(target);
			} else {
				for (let key in this.windows) {
					targets.push(key);
				}
			}
			targets.forEach((t) => {
				let x1 = setting.player.window.x;
				let y1 = setting.player.window.y;
				let x2 = x1 + setting.player.window.width;
				let y2 = y1 + setting.player.window.height;
				
				do {
					// 플레이어와 미리보기 창의 x축 위치가 유사할 경우 y축 확장
					if (Math.abs(setting.viewer.window.x - x1) > margin) break;
					if (Math.abs(setting.viewer.window.x + setting.viewer.window.width - x2) > margin) break;
					
					y1 = Math.min(y1, setting.viewer.window.y);
					y2 = Math.max(y2, setting.viewer.window.y + setting.viewer.window.height);
					
				} while(false);
				
				binder.moveWindow(t
						, x1 + margin
						, y1 + margin
						, (x2 - x1) - (margin * 2)
						, (y2 - y1) - (margin * 2)
						, true);
			});
		}
};
window.openAddon = function(name, target, x, y, w, h) { SmiEditor.Addon.open(name, target, x, y, w, h); }
window.extSubmit = function(method, url, values, withoutTag=true) {
	if (typeof values == "string") {
		let name = values;
		let editor = SmiEditor.selected;
		if (editor) {
			const text = editor.getText();
			let value = "";
			if (text.selection[0] < text.selection[1]) {
				// 선택된 내용물 가져오기
				value = text.text.substring(text.selection[0], text.selection[1]);
				
			} else {
				// 선택된 게 없으면
				const lines = text.text.split("\n");
				const lineNo = text.text.substring(0, text.selection[0]).split("\n").length - 1;
				
				// 현재 문단 or 싱크 맨 윗줄 찾기
				let syncLineNo = lineNo;
				while (syncLineNo >= 0) {
					const line = lines[syncLineNo];
					if (!line || line.substring(0, 6).toUpperCase() == "<SYNC ") {
						break;
					}
					syncLineNo--;
				}
				
				if (syncLineNo >= 0) {
					// 다음 문단 or 싱크 라인 찾기
					let nextSyncLineNo = syncLineNo + 1;
					while (nextSyncLineNo < lines.length) {
						const line = lines[nextSyncLineNo];
						if (!line || line.substring(0, 6).toUpperCase() == "<SYNC ") {
							break;
						}
						nextSyncLineNo++;
					}
					
					if (nextSyncLineNo < lines.length) {
						// 현재 싱크 내용물 선택
						value = lines.slice(syncLineNo + 1, nextSyncLineNo).join("\n");
						
					} else {
						// 현재 줄 선택
						value = lines[lineNo];
					}
				}
			}
			
			// 맞춤법 검사기 같은 데에 보내기 전에 태그 탈출 처리
			if (withoutTag) {
				Subtitle._tmp.innerHTML = value.replaceAll(/<br>/gi, " ");
				[...Subtitle._tmp.querySelectorAll("style")].forEach((el) => { el.innerHTML = ""; }); // <STYLE> 태그 내의 주석은 innerText로 잡힘
				value = Subtitle._tmp.innerText;
				value = value.replaceAll("​", "").replaceAll("　", " ").replaceAll(" ", " ");
				while (value.indexOf("  ") >= 0) {
					value = value.replaceAll("  ", " ");
				}
				while (value.indexOf("  ") >= 0) { // &nbsp;에서 만들어진 건 이쪽으로 옴
					value = value.replaceAll("  ", " ");
				}
			}
			
			const params = {};
			params[name] = value;
			SmiEditor.Addon.openExtSubmit(method, url, params);
		}
	} else {
		SmiEditor.Addon.openExtSubmit(method, url, params);
	}
}
window.extSubmitSpeller = function () {
	if (!window.chrome?.webview && binder._) {
		// 웹샘플인 경우 신버전 사용 불가
		extSubmit("post", "https://nara-speller.co.kr/old_speller/results", "text1");
		setTimeout(() => { alert("웹샘플에서는 구버전으로 보여줍니다."); }, 1000);
		return;
	}
	let editor = SmiEditor.selected;
	if (editor) {
		const text = editor.getText();
		let value = "";
		if (text.selection[0] < text.selection[1]) {
			// 선택된 내용물 가져오기
			value = text.text.substring(text.selection[0], text.selection[1]);
			
		} else {
			// 선택된 게 없으면
			const lines = text.text.split("\n");
			const lineNo = text.text.substring(0, text.selection[0]).split("\n").length - 1;
			
			// 현재 문단 or 싱크 맨 윗줄 찾기
			let syncLineNo = lineNo;
			while (syncLineNo >= 0) {
				const line = lines[syncLineNo];
				if (!line || line.substring(0, 6).toUpperCase() == "<SYNC ") {
					break;
				}
				syncLineNo--;
			}
			
			if (syncLineNo >= 0) {
				// 다음 문단 or 싱크 라인 찾기
				let nextSyncLineNo = syncLineNo + 1;
				while (nextSyncLineNo < lines.length) {
					const line = lines[nextSyncLineNo];
					if (!line || line.substring(0, 6).toUpperCase() == "<SYNC ") {
						break;
					}
					nextSyncLineNo++;
				}
				
				if (nextSyncLineNo < lines.length) {
					// 현재 싱크 내용물 선택
					value = lines.slice(syncLineNo + 1, nextSyncLineNo).join("\n");
					
				} else {
					// 현재 줄 선택
					value = lines[lineNo];
				}
			}
		}
		
		// 태그 탈출 처리
		Subtitle._tmp.innerHTML = value.replaceAll(/<br>/gi, " ");
		[...Subtitle._tmp.querySelectorAll("style")].forEach((el) => { el.innerHTML = ""; }); // <STYLE> 태그 내의 주석은 innerText로 잡힘
		value = Subtitle._tmp.innerText;
		value = value.replaceAll("​", "").replaceAll("　", " ").replaceAll(" ", " ");
		while (value.indexOf("  ") >= 0) {
			value = value.replaceAll("  ", " ");
		}
		while (value.indexOf("  ") >= 0) { // &nbsp;에서 만들어진 건 이쪽으로 옴
			value = value.replaceAll("  ", " ");
		}
		
		// 고유명사 전처리
		const ac = setting.autoComplete;
		const groups = [
				{ list: [...ac.name.list], "0": ac.name.replace0, "1": ac.name.replace1 }
			,	{ list: [...ac.word.list], "0": ac.word.replace0, "1": ac.word.replace1 }
		];
		groups.forEach((group) => {
			const replaceList = [];
			group.list.sort((a,b) => { // 긴 단어를 먼저 변환하도록 정렬
				return a.length < b.length ?  1 :
				       a.length > b.length ? -1 : 0;
			});
			group.list.forEach((word) => {
				word = word.trim();
				if (!word) return;
				
				const last = word[word.length - 1];
				if ('가' <= last && last <= '힣') {
					const c = (last.charCodeAt() - 44032) % 28;
					if (c == 0) {
						replaceList.push([word, "0"]);
					} else {
						replaceList.push([word, "1"]);
					}
					
				} else if (('a' <= last && 'z' <= last)
				        || ('A' <= last && 'Z' <= last)) {
					const c = last.charCodeAt() % 32;
					switch (c) {
						case  3: // C
						case 11: // K
						case 12: // L
						case 13: // M
						case 14: // N
						case 16: // P
							replaceList.push([word, "1"]);
							break;
						default:
							replaceList.push([word, "0"]);
					}
				} else if ('0' <= last && last <= '9') {
					const c = last.charCodeAt() - 48;
					switch (c) {
						case 2: // 이
						case 4: // 사
						case 5: // 오
						case 9: // 구
							replaceList.push([word, "0"]);
							break;
						default:
							replaceList.push([word, "1"]);
					}
				}
			});
			
			replaceList.forEach((item) => {
				value = value.replaceAll(item[0], group[item[1]]);
			});
		});
		
		// 신버전 창 켜진 후 스크립트로 검사 실행
		SmiEditor.Addon.openExt("https://nara-speller.co.kr/speller"
		,	[	"window.taChekcer = setInterval(() => {"
			,	"	const ta = document.getElementsByTagName('textarea')[0];"
			,	"	if (ta) clearInterval(window.taChecker);"
			,	"	else return;"
			,	`	ta.value = ${ JSON.stringify(value) };`
			,	"	ta.dispatchEvent(new Event('input', { bubbles: true }));"
			,	"	setTimeout(() => {"
			,	"		const buttons = document.getElementsByTagName('button');"
			,	"		let btnToggle = null;"
			,	"		let btnSubmit = null;"
			,	"		[...buttons].forEach((button) => {"
			,	"			if (button.getAttribute('aria-label')?.indexOf('강한') >= 0) {"
			,	"				btnToggle = button;"
			,	"			};"
			,	"			if (button.innerText.indexOf('검사하기') >= 0) {"
			,	"				btnSubmit = button;"
			,	"			};"
			,	"		});"
			,	"		btnToggle?.click();"
			,	"		setTimeout(() => { btnSubmit?.click(); }, 00);"
			,	"	});"
			,	"}, 100);"
			].join("\n")
		);
	}
}

window.runColorPicker = function(useWvPicker=false) {
	const editor = SmiEditor.selected;
	if (!editor) return;
	
	const modal = document.getElementById("colorPicker");
	const input = modal.querySelector("input[type=color]");
	
	// 색상코드 찾아서 블록지정
	const cursor = editor.cm.getCursor();
	const lineNo = cursor.line;
	const line = editor.cm.getLine(lineNo);
	let found = -1;
	let value = "FFFFFF";
	
	do { // #RRGGBB 찾기
		let begin = -1;
		let end = -1;
		let rgb = null;
		let pos = 0;
		
		do {
			// 커서보다 앞에서 찾기
			let now = line.substring(0, cursor.ch).indexOf("#", pos);
			if (now < 0) break;
			pos = now + 1;
			if (line.length < now+7) {
				continue;
			}
			const color = line.substring(now+1, now +7);
			if (!isFinite("0x" + color)) {
				continue;
			}
			begin = now;
			rgb = color;
		} while (begin >= 0);
		
		if (begin < found) {
			// 위에서 찾은 다른 태그가 더 커서에 가까움
			break;
		}
		
		if (begin < 0) {
			// 커서보다 뒤에 있는 것도 찾기
			let skip = 0;
			let next = -1;
			while ((next = line.indexOf("#", skip)) >= 0) {
				if (line.length < next+7) {
					break;
				}
				const color = line.substring(next+1, next+7);
				if (!isFinite("0x" + color)) {
					skip = next + 1;
					continue;
				}
				rgb = color;
				skip = (begin = next) + 7;
				break;
			}
			if (begin < 0) {
				break;
			}
		}
		
		value = rgb;
		editor.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: begin+7 });
		found = begin;
	} while (false);
	
	do { // &Hbbggrr& 찾기
		let begin = -1;
		let end = -1;
		let bgr = null;
		let pos = 0;
		
		do {
			// 커서보다 앞에서 찾기
			let now = line.substring(0, cursor.ch).indexOf("&H", pos);
			if (now < 0) break;
			pos = ++now;
			if (line.length < now+8 || line[now+7] != "&") {
				continue;
			}
			const color = line.substring(now+1, now+7);
			if (!isFinite("0x" + color)) {
				continue;
			}
			begin = now;
			bgr = color;
		} while (true);
		
		if (begin < found) {
			// 위에서 찾은 다른 태그가 더 커서에 가까움
			break;
		}
		
		if (begin < 0) {
			// 커서보다 뒤에 있는 것도 찾기
			let skip = 0;
			let next = -1;
			while ((next = line.indexOf("&H", skip)) >= 0) {
				next++;
				if (line.length < next+7) {
					break;
				}
				const color = line.substring(next+1, next+7);
				if (!isFinite("0x" + color)) {
					skip = next;
					continue;
				}
				bgr = color;
				skip = (begin = next) + 7;
				break;
			}
			if (begin < 0) {
				break;
			}
		}
		
		value = bgr.substring(4,6) + bgr.substring(2,4) + bgr.substring(0,2);
		editor.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: begin+7 });
		found = begin;
	} while (false);
	
	input.value = input.nextSibling.value = "#" + value;
	
	window.targetOfPosPicker = document.activeElement;
	if (useWvPicker) {
		modal.showModal();
		input.click();
	} else {
		binder.runColorPicker();
	}
}

SmiEditor.prototype.detectPos = function(mode = -1) {
	let ox = 0, oy = 0;
	const cursor = this.cm.getCursor();
	const lineNo = cursor.line;
	const line = this.cm.getLine(lineNo);
	let tag = null;
	let value = null;
	let foundTag = -1;
	let rMode = 0;
	
	if (mode != 0) {
		do { // \clip, \iclip, \sclip, \siclip 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+6, line.length-1)).lastIndexOf("\\clip(")) < 0) {
					if ((tagPos = line.substring(0, Math.min(cursor.ch+7, line.length-1)).lastIndexOf("\\iclip(")) < 0) {
						if ((tagPos = line.substring(0, Math.min(cursor.ch+7, line.length-1)).lastIndexOf("\\sclip(")) < 0) {
							if ((tagPos = line.substring(0, Math.min(cursor.ch+8, line.length-1)).lastIndexOf("\\siclip(")) < 0) {
								break;
							} else {
								begin = tagPos + 8;
							}
						} else {
							begin = tagPos + 7;
						}
					} else {
						begin = tagPos + 7;
					}
				} else {
					begin = tagPos + 6;
				}
				if ((end = line.indexOf(")", begin)) < 0) break;
			} while (false);
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\clip(")) < 0) {
					if ((tagPos = line.indexOf("\\iclip(")) < 0) {
						if ((tagPos = line.indexOf("\\sclip(")) < 0) {
							if ((tagPos = line.indexOf("\\siclip(")) < 0) {
								break;
							} else {
								begin = tagPos + 8;
							}
						} else {
							begin = tagPos + 7;
						}
					} else {
						begin = tagPos + 7;
					}
				} else {
					begin = tagPos + 6;
				}
				if ((end = line.indexOf(")", begin)) < 0) break;
			}
			
			tag = line.substring(tagPos, begin - 1);
			value = line.substring(begin, end).trim().replaceAll("  ", " ");
			if (tag == "0,0,0,0") {
				value = ""; // 자동완성 기본값 무시
			} else {
				const values = value.split(",");
				while (values.length == 4) {
					// x1,y1,x2,y2 사각형 좌표일 경우 다각형 좌표로 치환
					if (!isFinite(values[0])) break; const x1 = Number(values[0]);
					if (!isFinite(values[1])) break; const y1 = Number(values[1]);
					if (!isFinite(values[2])) break; const x2 = Number(values[2]);
					if (!isFinite(values[3])) break; const y2 = Number(values[3]);
					value = `m ${x1} ${y1} l ${x2} ${y1} ${x2} ${y2} ${x1} ${y2}`;
					rMode = 1; // 자동이면 사각형 선택기
					break;
				}
			}
			rMode = 2; // 자동 \clip이면 다각형 선택기
			
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
		} while (false);
		
		do { // \p1 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+3, line.length-1)).lastIndexOf("\\p1")) < 0) break;
				if ((tagPos = line.indexOf("}", tagPos)) < 0) break;
				if ((end = line.indexOf("{", (begin = tagPos + 1))) < 0) {
					end = line.length;
				}
			} while (false);
			
			if (0 < foundTag && begin < foundTag && foundTag < cursor.ch) {
				// 위에서 찾은 다른 태그가 더 커서에 가까움
				break;
			}
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\p1")) < 0) break;
				if ((tagPos = line.indexOf("}", tagPos)) < 0) break;
				if ((end = line.indexOf("{", (begin = tagPos + 1))) < 0) {
					end = line.length;
				}
			}
			
			tag = "p1";
			value = line.substring(begin, end).trim().replaceAll("  ", " ");
			rMode = 2; // 자동 \p1이면 다각형 선택기
			
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
		} while (false);
	}
	
	if (mode < 1) {
		do { // \pos 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+5, line.length-1)).lastIndexOf("\\pos(")) < 0) break;;
				if ((end = line.indexOf(")", (begin = tagPos + 5))) < 0) break;
			} while (false);
			
			if (0 < foundTag && begin < foundTag && foundTag < cursor.ch) {
				// 위에서 찾은 다른 태그가 더 커서에 가까움
				break;
			}
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\pos(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 5))) < 0) break;
			}
			
			rMode = 0;
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
			tag = "pos";
			value = line.substring(begin, end);
		} while (false);
		
		do { // \dpos 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+6, line.length-1)).lastIndexOf("\\dpos(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 6))) < 0) break;
			} while (false);
			
			if (0 < foundTag && begin < foundTag && foundTag < cursor.ch) {
				// 위에서 찾은 다른 태그가 더 커서에 가까움
				break;
			}
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\dpos(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 6))) < 0) break;
			}
			
			rMode = 0;
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
			tag = "dpos";
			value = line.substring(begin, end);
		} while (false);
		
		do { // \move 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+6, line.length-1)).lastIndexOf("\\move(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 6))) < 0) break;
			} while (false);
			
			if (0 < foundTag && begin < foundTag && foundTag < cursor.ch) {
				// 위에서 찾은 다른 태그가 더 커서에 가까움
				break;
			}
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\move(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 6))) < 0) break;
			}
			const values = line.substring(begin, end).split(",");
			if (values.length > 2) {
				// (x1,y1,x2,y2) 있으면 x2,y2를 선택
				begin += values[0].length + values[1].length + 2;
			}
			rMode = 0;
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
			tag = "move";
			value = line.substring(begin, end);
		} while (false);
		
		do { // \dmove 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+7, line.length-1)).lastIndexOf("\\dmove(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 7))) < 0) break;
			} while (false);
			
			if (0 < foundTag && begin < foundTag && foundTag < cursor.ch) {
				// 위에서 찾은 다른 태그가 더 커서에 가까움
				break;
			}
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\dmove(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 7))) < 0) {
					break;
				}
			}
			
			const values = line.substring(begin, end).split(",");
			if (values.length > 2) {
				// (x1,y1,x2,y2) 있으면 x2,y2를 선택
				begin += values[0].length + values[1].length + 2;
			}
			rMode = 0;
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
			tag = "dmove";
			value = line.substring(begin, end);
		} while (false);
		
		do { // \org 태그 찾기
			let tagPos = -1;
			let begin = -1;
			let end = -1;
			
			do {
				// 커서보다 앞에서 찾기
				if ((tagPos = line.substring(0, Math.min(cursor.ch+5, line.length-1)).lastIndexOf("\\org(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 5))) < 0) break;
			} while (false);
			
			if (0 < foundTag && begin < foundTag && foundTag < cursor.ch) {
				// 위에서 찾은 다른 태그가 더 커서에 가까움
				break;
			}
			
			if (begin < 0 || end < 0) {
				// 커서보다 뒤에 있는 것도 찾기
				if ((tagPos = line.indexOf("\\org(")) < 0) break;
				if ((end = line.indexOf(")", (begin = tagPos + 5))) < 0) break;
			}
			
			rMode = 0;
			this.cm.setSelection({ line: lineNo, ch: begin }, { line: lineNo, ch: end });
			foundTag = tagPos;
			tag = "org";
			value = line.substring(begin, end);
		} while (false);
	}
	
	// 현재 해당 값 변경은 막아두긴 했지만, 활성화했을 때 이게 없으면 좌표가 어긋날 수 있음
	if (tag != "p1") {
		ox = oy = 0;
	}
	
	return {
			line: line
		,	tag: tag
		,	value: value
		,	rMode: rMode
		,	ox: ox
		,	oy: oy
	}
}
SmiEditor.prototype.movePos = function(x=0, y=0) {
	const pos = this.detectPos(0);
	if (!pos.tag) return;
	
	const values = pos.value.split(",");
	try {
		if (!isFinite(values[0] = eval(values[0]))) return;
		if (!isFinite(values[1] = eval(values[1]))) return;
	} catch (e) {
		return;
	}
	values[0] = Number(values[0]) + x;
	values[1] = Number(values[1]) + y;
	this.inputText(values.join(","));
}
window.movePos = function(x=0, y=0) {
	SmiEditor.selected?.movePos(x, y);
}

// mode 0: 점 / 1: 사각형 / 2: 다각형 / -1: 자동
window.runPosPicker = function(mode = -1) {
	const editor = SmiEditor.selected;
	if (!editor) return;
	
	const pos = editor.detectPos(mode);
	
	if (mode < 0) mode = pos.rMode;
	
	if (mode == 0) {
		pos.value = 0;
		do { // \frz 태그 찾기
			let begin = pos.line.indexOf("\\frz");
			if (begin < 0) {
				break;
			} else {
				begin += 4;
			}
			let end = pos.line.indexOf("\\", begin);
			if (end < 0) {
				end = pos.line.indexOf("}", begin);
			}
			if (end < 0) {
				break;
			}
			let frz = pos.line.substring(begin, end);
			if (isFinite(frz)) {
				pos.value = frz;
			}
		} while (false);
	}
	
	let vw = Subtitle.video.width;
	let vh = Subtitle.video.height;
	const assHold = editor.owner.assHold;
	const w = assHold.area.querySelector("div.tab-ass-appends input.inputPlayResX").value;
	const h = assHold.area.querySelector("div.tab-ass-appends input.inputPlayResY").value;
	if (isFinite(w) && isFinite(h)) {
		// ASS 기준점 따로 있으면 가져옴
		vw = Number(w);
		vh = Number(h);
	}
	
	binder.runPosPicker(
			mode, pos.ox, pos.oy, pos.value
		,	setting.player.window.x    , setting.player.window.y
		,	setting.player.window.width, setting.player.window.height
		,	vw, vh
		,	setting.window.x    , setting.window.y
		,	setting.window.width, setting.window.height
	);
}

/**
 * SMI 노래방 자막 기반으로 ASS {\k} 기반 스크립트 생성
 * 색상태그 이외에 다른 걸 중간에 섞어 쓰지 않는다고 가정
 * ASS 변환 스크립트 이외의 주석은 없다고 가정
 * 
 * TODO: 현재 RUBY 태그 있으면 정상적으로 동작하지 않음
 *       정렬 문제도 있는데, 그냥 날리는 게 맞나...?
 *       굳이 한다면
 *       1. RUBY 태그를 먼저 제거하고 돌리기
 *       2. RUBY 태그 내용물만 따로 돌리고 정렬 맞추기
 */
window.setAssKaraokeFromSmi = function(kf=false) {
	const editor = SmiEditor.selected;
	if (!editor) return;
	
	const smiFile = new SmiFile(editor.cm.getValue());
	
	let groups = [];
	
	// TODO: 아래 무시하고 다시 처음부터 짤 것
	// 1. 텍스트 일치 여부로 1차 그룹 분리
	// 2. 색상 일치 체크 및 분리
	// 3. 역진행 여부 체크 및 분리
	// 4. 싱크 재구성
	{
		
		{	// 텍스트 일치 여부로 1차 그룹 분리
			let group = null;
			let lastLineTexts = [];
			smiFile.body.forEach((smi, s) => {
				const lines = smi.text.split(/<br>/gi);
				
				let newGroup = false;
				if (lastLineTexts.length == lines.length) {
					for (let i = 0; i < lines.length; i++) {
						Subtitle._tmp.innerHTML = lines[i];
						if (Subtitle._tmp.innerText != lastLineTexts[i]) {
							newGroup = true;
							break;
						}
					}
				} else {
					newGroup = true;
				}
				
				if (newGroup) {
					groups.push(group = {
							lineCount: lines.length
						,	smis: [], c1: [], c2: []
					});
					lastLineTexts = [];
					for (let i = 0; i < lines.length; i++) {
						Subtitle._tmp.innerHTML = lines[i];
						lastLineTexts.push(Subtitle._tmp.innerText.trim());
					}
				}
				smi.lineAttrs = [];
				for (let i = 0; i < lines.length; i++) {
					const attrs = Smi.toAttrs(lines[i]);
					const newAttrs = [];
					attrs.forEach((attr) => {
						if (attr.text) {
							newAttrs.push(attr);
						} else if (attr.attrs) {
							const furiAttrs = [];
							const rubyAttrs = [];
							attr.furigana.forEach((aAttr) => {
								if (aAttr.text) {
									furiAttrs.push(aAttr);
								}
							});
							attr.attrs.forEach((aAttr) => {
								if (aAttr.text) {
									rubyAttrs.push(aAttr);
								}
							});
							attr.furigana = furiAttrs;
							attr.attrs = rubyAttrs;
							newAttrs.push(attr);
						}
					});
					smi.lineAttrs.push(newAttrs);
				}
				group.smis.push(smi);
			});
		}
		
		{	// 색상 일치 체크 및 분리
			const newGroups = [];
			function splitGroup(group) {
				console.log("splitGroup", group);
				for (let i = 0; i < group.lineCount; i++) {
					let maxAttrCount = 1;
					for (let j = 0; j < group.smis.length; j++) {
						let count = group.smis[j].lineAttrs.length;
						if (count == 1 && group.smis[j].lineAttrs[0].attrs) {
							count = group.smis[j].lineAttrs[0].attrs.length;
						}
						if (count > 1) {
							maxAttrCount = count;
						}
					}
					if (maxAttrCount == 1) {
						// 그룹 내 색상 변화 없는 줄은 무시
						continue;
					}
					
					const firstAttrs = group.smis[0].lineAttrs[i];
					let firstLastAttr = firstAttrs[firstAttrs.length - 1];
					if (firstLastAttr.attrs) {
						firstLastAttr = firstLastAttr.attrs[firstLastAttr.attrs.length - 1];
					}
					let c2 = firstLastAttr.fc;
					let c2end = 1;
					for (; c2end < group.smis.length; c2end++) {
						const attrs = group.smis[c2end].lineAttrs[i];
						let lastAttr = attrs[attrs.length - 1];
						if (lastAttr.attrs) {
							lastAttr = lastAttr.attrs[lastAttr.attrs.length - 1];
						}
						if (lastAttr.fc != c2) {
							break;
						}
					}
					
					let firstFirstAttr = firstAttrs[0];
					if (firstFirstAttr.attrs) {
						firstFirstAttr = firstFirstAttr.attrs[0];
					}
					let c1 = firstFirstAttr.fc;
					
					let lastFirstAttr = firstFirstAttr;
					let j = 1;
					for (; j < group.smis.length; j++) {
						let nextFirstAttr = group.smis[j].lineAttrs[i][0];
						if (nextFirstAttr.attrs) {
							nextFirstAttr = nextFirstAttr.attrs[0];
						}
						if (c1 == nextFirstAttr.fc) {
							lastFirstAttr = nextFirstAttr;
							break;
						}
						// 아직 첫 글자가 중간색인 경우 넘어감
						c1 = nextFirstAttr.fc;
					}
					
					for (; j < group.smis.length; j++) {
						let nextFirstAttr = group.smis[j].lineAttrs[i][0];
						if (nextFirstAttr.attrs) {
							nextFirstAttr = nextFirstAttr.attrs[0];
						}
						if (c1 != nextFirstAttr.fc) {
							// 첫 글자 색이 바뀌면 그룹 끊기
							break;
						}
						if (nextFirstAttr.text.length < nextFirstAttr.text.length) {
							// 칠해진 글자수 역전되면 그룹 끊기
							break;
						}
						lastFirstAttr = nextFirstAttr;
					}
					
					if (j < group.smis.length) {
						// 그룹 끊기
						const c1s = JSON.parse(JSON.stringify(group.c1));
						const c2s = JSON.parse(JSON.stringify(group.c2));
						c1s[i] = c1;
						c2s[i] = c2;
						splitGroup({ lineCount: group.lineCount, smis: group.smis.slice(0, j), c1: c1s, c2: c2s });
						splitGroup({ lineCount: group.lineCount, smis: group.smis.slice(j   ), c1: group.c1, c2: group.c2 });
						return;
					} else {
						group.c1[i] = c1;
						group.c2[i] = c2;
					}
				}
				newGroups.push(group);
			}
			groups.forEach(splitGroup);
			groups = newGroups;
		}
		
		const k = kf ? 'kf' : 'k';
		groups.forEach((group) => {
			if (group.smis.length < 2) return;
			
			group.smis.forEach((smi) => {
				smi.furiAttrs = [];
				for (let i = 0; i < group.lineCount; i++) {
					const attrs = smi.lineAttrs[i];
					let withRuby = false;
					for (let j = 0; j < attrs.length; j++) {
						if (attrs[j].attrs) {
							withRuby = true;
							break;
						}
					}
					if (withRuby) {
						let furiAttrs = [];
						let lineAttrs = [];
						let junkAttr = null;
						let c = group.c1[i];
						attrs.forEach((attr) => {
							if (attr.attrs) {
								junkAttr = null;
								attr.furigana.forEach((aAttr) => {
									if (aAttr.fc == group.c2[i]) {
										//
									} else {
										aAttr.fc = c;
									}
									furiAttrs.push(aAttr);
								});
								attr.attrs.forEach((aAttr) => {
									if (aAttr.fc == group.c2[i]) {
										c = group.c2[i];
									} else {
										aAttr.fc = c;
									}
									lineAttrs.push(aAttr);
								});
							} else {
								if (junkAttr) {
									junkAttr.text += attr.text;
								} else {
									junkAttr = new Attr(attr, attr.text);
									junkAttr.fc = c;
									junkAttr.junk = true;
									furiAttrs.push(junkAttr);
								}
								lineAttrs.push(attr);
							}
						});
						smi.furiAttrs.push(furiAttrs);
						smi.lineAttrs[i] = lineAttrs;
					} else {
						smi.furiAttrs.push([]);
					}
				}
			});
			
			let scripts = [];
			for (let i = 0; i < group.lineCount; i++) {
				let start = group.smis[0].start;
				if (!group.c1[i] || !group.c2[i]) {
					let script = `0,,${group.smis.length},line${i},`;
					const attrs = group.smis[0].lineAttrs[i];
					for (let j = 0; j < attrs.length; j++) {
						const attr = attrs[j];
						if (attr.attrs) {
							for (let k = 0; k < attr.attrs.length; k++) {
								script += attr.attrs[k].text;
							}
						} else {
							script += attr.text;
						}
					}
					scripts.push(script.replaceAll("}{", ""));
					continue;
				}
				const c1 = `${group.c1[i].substring(4,6)}${group.c1[i].substring(2,4)}${group.c1[i].substring(0,2)}`;
				const c2 = `${group.c2[i].substring(4,6)}${group.c2[i].substring(2,4)}${group.c2[i].substring(0,2)}`;
				let script = `0,,${group.smis.length},line${i},{\\c&H${c1}&\\2c&H${c2}&}`;
				let lastFilled = "";
				let lastChar = null;
				group.smis.forEach((smi) => {
					let filled = "";
					const attrs = smi.lineAttrs[i];
					for (let j = 0; j < attrs.length; j++) {
						const attr = attrs[j];
						if (attr.attrs) {
							for (let k = 0; k < attr.attrs.length; k++) {
								if (attr.attrs[k].fc == group.c2[i]) {
									break;
								}
								filled += attr.attrs[k].text;
							}
						} else {
							if (attr.fc == group.c2[i]) {
								break;
							}
							filled += attr.text;
						}
					}
					if (filled == lastFilled) {
						return;
					}
					if (lastChar) {
						script += `{\\${k}${Math.round((smi.start - start) / 10)}}${lastChar}`;
					}
					lastChar = filled.substring(lastFilled.length);
					lastFilled = filled;
					start = smi.start;
				});
				if (lastChar) {
					script += `{\\${k}50}}${lastChar}`;
				}
				scripts.push(script.replaceAll("}{", ""));
			}
			console.log("scripts", scripts);
			group.smis[0].text = `<!--\n${ scripts.join("\n") }\n-->\n` + group.smis[0].text;
		});
	}
	
	/*
	let group = { lines: [] };
	
	smiFile.body.forEach((smi) => {
		const lines = smi.text.split(/<br>/gi);
		for (let i = 0; i < lines.length; i++) {
			let text = "";
			let step = -1;
			const attrs = Smi.toAttrs(lines[i]);
			let lastFc = ""; // 비활성 색상 확인
			for (let j = attrs.length - 1; j >= 0; j--) {
				if (attrs[j].text) {
					lastFc = attrs[j].fc;
					break;
				}
			}
			attrs.forEach((attr) => {
				if (attr.attrs) {
					// RUBY 태그는 이중으로 들어감
					attr.attrs.forEach((attr) => {
						if (step < 0 && attr.text && lastFc == attr.fc) {
							step = text.length;
						}
						text += attr.text;
					});
				} else if (attr.text) {
					if (step < 0 && attr.text && lastFc == attr.fc) {
						step = text.length;
					}
					text += attr.text;
				}
			});
			
			lines[i] = { attrs: attrs, text: text, step: (step < 0 ? 0 : step) };
		}
		let keep = (group.lines.length == lines.length);
		if (keep) {
			// 줄 수가 같을 때
			for (let i = 0; i < lines.length; i++) {
				if (group.lines[i].text != lines[i].text) {
					// 태그를 제외한 텍스트가 달라졌으면 새 그룹
					keep = false;
					break;
				}
			}
		}
		if (keep) {
			smi.steps = [];
			smi.lines = [];
			lines.forEach((line, i) => {
				// 최종적으론 해당 그룹 마지막 싱크의 색상값을 구함
				line.attrs.forEach((attr) => {
					if (attr.attrs) {
						attr.attrs.forEach((attr) => {
							group.lines[i].fcTo = attr.fc;
						});
						return;
					}
					if (attr.fc) {
						group.lines[i].fcTo = attr.fc;
						return;
					}
				});
				smi.steps.push(line.step);
				smi.lines.push(line.attrs); // TODO: 일단 RUBY 태그 무시
			});
			group.smis.push(smi);
			
		} else {
			smi.steps = [];
			smi.lines = [];
			lines.forEach((line) => {
				smi.steps.push(line.step);
				const simpleAttrs = [];
				let lastAttr = null;
				let fc = null; // 마지막 색상 기억
				line.attrs.forEach((attr) => {
					if (attr.attrs) {
						// RUBY 태그는 이중으로 들어감
						fc = attr.attrs[attr.attrs.length - 1].fc;
						for (let i = 0; i < attr.attrs.length; i++) {
							attr.attrs[0].text += attr.attrs[i].text;
						}
						for (let i = 0; i < attr.furigana.length; i++) {
							attr.furigana[0].text += attr.furigana[i].text;
						}
						attr.attrs.length = 1;
						attr.furigana.length = 1;
					} else if (attr.fc) {
						fc = attr.fc;
					}
					if (lastAttr) {
						if (attr.attrs) {
							// TODO: RUBY 태그는 별도로 처리..가 될지 모르겠네..........
							simpleAttrs.push(last = attr);
						} else {
							// 이외에는 색상태그 무시하고 한 덩어리로 처리
							last.text += attr.text;
						}
					} else {
						simpleAttrs.push(attr);
					}
				});
				smi.lines.push(line.attrs = simpleAttrs);
				line.fcFrom = fc;
			});
			groups.push(group = {
					lines: lines
				,	smis: [smi]
			});
		}
	});
	
	const k = kf ? 'kf' : 'k';
	groups.forEach((group, g) => {
		if (group.smis.length < 2) return;
		
		group.lines.forEach((line, i) => {
			group.smis.forEach((smi) => {
				let step = line.text.length;
				const attrs = smi.lines[i];
				for (let j = attrs.length - 1; j >= 0; j--) {
					if (!attrs[j].text) continue;
					if (attrs[j].fc != line.fcFrom) break;
					step -= attrs[j].text.length;
				}
				smi.steps[i] = step;
			});
			line.kText = "";
		});
		
		let lastStart = group.smis[0].start;
		let lastSteps = [];
		group.lines.forEach((line) => { lastSteps.push(0); });
		let steps = group.smis[0].steps;
		group.smis.forEach((smi) => {
			group.lines.forEach((line, i) => {
				if (steps[i] < smi.steps[i]) {
					line.kText += `{\\${k}${Math.round((smi.start - lastStart) / 10) }}` + line.text.substring(lastSteps[i], steps[i]);
					lastSteps[i] = steps[i];
					steps[i] = smi.steps[i];
					lastStart = smi.start;
				}
			});
		});
		let comment = "<!-- ASS\n";
		group.lines.forEach((line, i) => {
			if (lastSteps[i] == 0) {
				delete line.fcFrom;
				delete line.fcTo;
				delete line.kText;
				comment += `0,,${group.smis.length},line${i},` + line.text + "\n";
				return;
			}
			const remains = line.text.substring(lastSteps[i]);
			if (remains) {
				let length = group.smis[group.smis.length - 1].start - lastStart;
				if (g + 1 < groups.length) {
					length = groups[g + 1].smis[0].start - lastStart;
				}
				line.kText += `{\\${k}${ Math.round((length) / 10) }}` + remains;
			}
			if (line.fcFrom && line.fcTo) {
				const fcTo   = `${line.fcTo  .substring(4,6)}${line.fcTo  .substring(2,4)}${line.fcTo  .substring(0,2)}`;
				const fcFrom = `${line.fcFrom.substring(4,6)}${line.fcFrom.substring(2,4)}${line.fcFrom.substring(0,2)}`;
				comment += `0,,${group.smis.length},line${i},` + (`{\\c&H${fcTo}&\\2c&H${fcFrom}&}` + line.kText).replaceAll("}{", "") + "\n";
			} else {
				comment += `0,,${group.smis.length},line${i},` + line.kText + "\n";
			}
		});
		comment += "-->\n";
		group.smis[0].text = comment + group.smis[0].text;
	});
	*/
	
	const smis = [];
	groups.forEach((group) => {
		smis.push(...group.smis);
	});
	
	smiFile.body = smis;
	editor.setValue(smiFile.toText());
	editor.render();
}