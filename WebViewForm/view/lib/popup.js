{
	const src = document.currentScript.src.split("?")[0];
	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = src.substring(0, src.length - 2) + "css";
	document.head.append(link);
}

document.addEventListener("keydown", function(e) {
	switch (e.key) {
		case "Escape": {
			requestClose();
			break;
		}
	}
});

window._close = window.close;
window.close = () => {
	if (windowName != "finder") {
		(opener ? opener.binder : binder).focus("editor");
	}
	if (opener) {
		window._close();
	}
};

// 종료 전 확인 필요한 경우 override
function requestClose() {
	window.close();
}

function confirmCancel() {
	confirm("작업을 취소하시겠습니까?"
	,	() => {
			window.close();
		}
	);
}

// 메인 폼에서 보내주는 메시지, 경우에 따라 override
function sendMsg(msg) {
	alert(msg);
}

window.windowName = null;

// alert 재정의
window._alert = alert;
alert = async (msg) => {
	if (windowName && opener?.binder) {
		await opener.binder.alert(windowName, msg);
	} else if (windowName && window.binder) {
		await binder.alert(windowName, msg);
	} else {
		_alert(msg);
	}
}
// confirm 재정의
window._confirm = confirm;
window.afterConfirmYes = () => {};
window.afterConfirmNo  = () => {};
confirm = (msg, yes, no) => {
	if (windowName) {
		if (opener) {
			opener.afterConfirmYes = yes ? yes : () => {};
			opener.afterConfirmNo  = no  ? no  : () => {};
			opener.binder.confirm(windowName, msg);
		} else {
			afterConfirmYes = yes ? yes : () => {};
			afterConfirmNo  = no  ? no  : () => {};
			if (window.binder) {
				binder.confirm(windowName, msg);
			} else {
				if (_confirm(msg)) {
					afterConfirmYes();
				} else {
					afterConfirmNo();
				}
			}
		}
	} else {
		const result = _confirm(msg);
		if (result) {
			if (yes) yes();
		} else {
			if (no) no();
		}
		return result;
	}
}

{	const dataMap = new WeakMap();
	window.eData = (el=null, key=null, value=null) => {
		if (!el) return null;
		
		let map = dataMap.get(el);
		if (!map) {
			dataMap.set(el, map = {});
		}
		if (key != null) {
			if (typeof key == "string") {
				if (value == null) {
					return map[key];
				}
				map[key] = value;
			} else if (typeof key == "object") {
				const paramMap = key;
				for (key in paramMap) {
					map[key] = paramMap[key];
				}
			}
		}
		return map;
	}
}

{
	window.onloads = [];
	window.ready = (fn) => {
		if (window.onloads != null) {
			window.onloads.push(fn);
			if (window.onloads.length == 1) {
				window.addEventListener("load", () => {
					// 웹샘플 iframe 버전에서 opener 세팅 전일 수 있음
					setTimeout(() => { afterReady(); }, 1);
				});
			}
		} else {
			try { fn(); } catch (e) {};
		}
	}
	window.afterReady = () => {
		window.onloads && onloads.forEach((fn) => {
			try { fn(); } catch (e) {};
		});
		window.onloads = null;
	}
}
ready(() => {
	// 우클릭 방지
	document.addEventListener("contextmenu", (e) => {
		e.preventDefault();
	});
	window.onkeydown = (e) => {
		switch(e.key) {
			case "F5": return false; // F5 새로고침 방지
		}
	};
	
	if (/Mac|iPhone|iPod|iPad/.test(navigator.userAgent)) {
		/* Mac에서 웹샘플 실행하는 경우 */
		const styleFont = document.createElement("style");
		styleFont.innerHTML = `
			@supports (font-family: -apple-system) {
				*, *::before, *::after {
					font-family: "Apple SD Gothic Neo" !important;
				}
			}\n`.replaceAll("\n\t\t\t", "\n");
		document.head.append(styleFont);
	}
	
	[...document.getElementsByTagName("textarea")].forEach((input) => {
		input.setAttribute("spellcheck", false);
	});
	[...document.getElementsByTagName("input")].forEach((input) => {
		input.setAttribute("autocomplete", "off");
	});
	
	if (windowName == "help") {
		const style = document.querySelector("style");
		if (style) {
			style.innerHTML += "\n* { user-select: text; }";
		}
	}
});

// opener가 있는 addon에서만 쓰임
window.loadAddonSetting = null;
window.saveAddonSetting = null;
if (opener) {
	opener.afterLoadAddonSetting = () => {};
	loadAddonSetting = (name, afterLoad) => {
		opener.afterLoadAddonSetting = afterLoad ? afterLoad : () => {};
		opener.binder.loadAddonSetting(name);
	}
	
	opener.afterSaveAddonSetting = () => {};
	saveAddonSetting = (name, text, afterSave) => {
		opener.afterSaveAddonSetting = afterSave ? afterSave : () => {};
		opener.binder.saveAddonSetting(name, text);
	}
} else {
	// 프레임 샘플에선 opener가 나중에 추가됨
	ready(() => {
		if (opener) {
			opener.afterLoadAddonSetting = () => {};
			loadAddonSetting = (name, afterLoad) => {
				opener.afterLoadAddonSetting = afterLoad ? afterLoad : () => {};
				opener.binder.loadAddonSetting(name);
			}
			
			opener.afterSaveAddonSetting = () => {};
			saveAddonSetting = (name, text, afterSave) => {
				opener.afterSaveAddonSetting = afterSave ? afterSave : () => {};
				opener.binder.saveAddonSetting(name, text);
			}
		}
	});
}

window.Progress = function() {
	(this.div   = document.createElement("div")).classList.add("ProgressModal"     );
	(this.bar   = document.createElement("div")).classList.add("ProgressModalBar"  );
	(this.inner = document.createElement("div")).classList.add("ProgressModalInner");
	this.inner.append(this.bar);
	this.div.append(this.inner, (this.text = document.createElement("span")));
	document.body.append(this.div);
	this.last = 0;
};
Progress.prototype.set = function (value, total) {
	const ratio = (total == 0) ? 1 : (value / total);
	if (0 < ratio && ratio < 1) { // 0, 1일 땐 무조건 실행
		// 과도한 UI 갱신 방지
		const now = new Date().getTime();
		if (now - this.last < 15) {
			return;
		}
		this.last = now;
	}
	this.bar.style.width = `calc(${ ratio * 100 }%)`;
	this.text.innerText = `${value}/${total}`;
	this.div.style.display = "block";
}
Progress.prototype.hide = function() {
	this.div.style.display    = "none";
}
// Progress 객체 없이 직접 다루는 경우
Progress.bars = {};
Progress.last = 0;
Progress.set = (selector, ratio, unit="calc([ratio] * 100%)") => {
	if (0 < ratio && ratio < 1) { // 0, 1일 땐 무조건 실행
		// 과도한 UI 갱신 방지
		const now = new Date().getTime();
		if (now - Progress.last < 15) {
			return;
		}
		Progress.last = now;
	}
	let bar = Progress.bars[selector];
	if (!bar) {
		let area = null;
		if (selector.indexOf(":eq(") > 0) {
			const parts = selector.split(":eq(");
			const index = Number(parts[1].split(")")[0]);
			area = document.querySelectorAll(parts[0])[index];
		} else {
			area = document.querySelector(selector);
		}
		Progress.bars[selector] = bar = document.createElement("div");
		bar.classList.add("progress-bar");
		area.classList.add("progress");
		area.prepend(bar);
	}
	bar.style.width = (unit.replaceAll("[ratio]", ratio));
}

function setColor(color) {
	let preset = `
	:root {
		--color-background   : [background];
		--color-selector     : [selector];
		--color-selector-80  : [selector]80;
		--color-border       : [border];
		--color-tab          : [tab];
		--color-tabBorder    : [tabBorder];
		--color-editor       : [editor];
		--color-text         : [text];
		--color-hover        : [hover];
		--color-hover-88     : [hover]88;
	}\n`;
	for (let name in color) {
		preset = preset.replaceAll(`[${name}]`, color[name]);
	}
	if (!window._style) {
		if (!(_style = document.getElementById("styleColor"))) {
			document.head.append(_style = document.createElement("style"));
		}
	}
	_style.innerHTML = preset;
}
// 설정 없어도 기본값 넣어주기
ready(() => {
	setColor({
			background: "#f0f0f0"
		,	selector  : "#c1c1c1"
		,	border    : "#aaaaaa"
		,	tab       : "#dddddd"
		,	tabBorder : "#888888"
		,	editor    : "#ffffff"
		,	text      : "#000000"
		,	hover     : "#ffffff"
	});
});