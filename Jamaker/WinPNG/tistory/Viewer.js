import "./Subtitle.Converter.js?261117";
import "./jszip.min.js";
import "./WinPNG.js?261112";

function initialSetting() {
	// 기본 폰트: 맑은 고딕
	Subtitle.DefaultStyle.Fontname = "맑은 고딕";
	// 기본 폰트 크기: 팟플레이어 18 기준
	Subtitle.DefaultStyle.Fontsize = Math.round(18 / 5.86 * (25.5 * 1.001) * 100) / 100;
	// ASS 줄표 들어간 대사 왼쪽 정렬 활성화
	AssEvent.useAlignDialogue = true;
	// ASS 후리가나 기본 위치에서 아래로 5%
	AssEvent.rubyPos = -0.05;
};

URL.files = {};
URL.from = function(blob) {
	const url = URL.createObjectURL(blob);
	this.files[url] = blob;
	return url;
}
URL.clear = function(required) {
	for (let url in this.files) {
		if (url == required) continue;
		URL.revokeObjectURL(url);
		delete this.files[url];
	}
}
URL.reset = function(blob) {
	this.clear();
	return this.from(blob);
}

const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.userAgentData && navigator.userAgentData.mobile);

let winPNG;
let inputUrl;
let zipFileName;
let isPureZip = false;
let ivTarget;
let cbJamaker;
let areaSettingZip;
let viewFileList;
let previewWindow;
let alertLayer;
let toConverts = [];
let popup;

const input = new Image();
input.crossorigin = "anonymous";
const canvas = document.createElement("canvas");
input.onload = async function() {
	try {
		winPNG.classList.add("progress");
		
		areaSettingZip.style.display = "none";
		viewFileList.innerHTML = "";
		viewFileList.style.minWidth = "";
		
		const bmp = new BufferedImage(this);
		if (!BufferedImage.canTrust()) {
			await bmp.decodeFromUrl();
		}
		const possibility = WithTarget.possibility(bmp);
		let parsed = await WithTarget.fromBitmap(bmp, possibility);
		
		if (!parsed) {
			// 키값 입력받아서 재시도
			const key = prompt("이미지를 해석할 수 없습니다.\n비밀번호가 있다면 키를 입력하세요.");
			parsed = await WithTarget.fromBitmap(bmp, possibility, getShift(key), getXors(key));
			
			if (!parsed) {
				showTargetImage(bmp);
				setTimeout(() => {
					alert("해석 실패");
				}, 100);
				files = oldFiles;
				return;
			}
		}
		
		previewWindow.close();
		showTargetImage(parsed.targetImage);
		winPNG.classList.add("open");
		setTimeout(() => {
			document.querySelector(".phocus-close-btn").click();
		}, 1);
		
		parsed.containers.sort((cont1, cont2) => {
			return compare(cont1.path, cont2.path);
		});
		toConverts = [];
		for (let cont of parsed.containers) {
			const result = await addFile(cont);
			toConverts.push(...result.toConverts);
		}
		convert(0);
		
		resizeViewFileList();
		
	} catch (e) {
		console.error(e);
		if (e.message.indexOf("cross-origin") > 0) {
			alert("외부 URL은 열 수 없습니다.");
		}
	}
	winPNG.classList.remove("progress");
}
input.onerror = function(err) {
	alert("열지 못했습니다.");
}
async function convert(i) {
	if (i >= toConverts.length) {
		toConverts = [];
		return;
	}
	const toConvert = toConverts[i];
	const holds = toConvert.holds;
	
	Subtitle.video.fs  = holds[0].fs;
	Subtitle.video.kfs = holds[0].kfs ?? [];
	
	if (toConvert.type == "smi") {
		const smiText = SmiFile.holdsToText(holds, true, true, -1);
		const smiFile = new File([new Blob(["\uFEFF" + smiText], { type: "text/plain;charset=utf-8" })], toConvert.filename);
		const smiUrl = URL.from(smiFile);
		toConvert.a.setAttribute("data-smi", smiUrl);
		toConvert.subA.href = smiUrl;
		toConvert.subA.classList.remove("processing");
		
	} else if (toConvert.type == "ass") {
		const append = new AssFile(holds[0].ass ?? "");
		const appendParts = [];
		append.parts.forEach((part) => {
			switch (part.name) {
				case "Script Info":
				case "V4+ Styles":
				case "Events": {
					break;
				}
				default: {
					appendParts.push(part);
				}
			}
		});
		let x = 1920;
		let y = 1080;
		const info = append.getInfo();
		if (info) {
			let playResX = info.get("PlayResX");
			let playResY = info.get("PlayResY");
			if (playResX && playResY) {
				x = playResX;
				y = playResY;
			}
		}
		holds.forEach((hold) => {
			hold.smiFile = new SmiFile(hold.text);
		});
		const assFileObj = SmiFile.holdsToAss(holds, appendParts, append.getStyles().body, append.getEvents().body, x, y);
		assFileObj.gradation();
		if (holds[0].automations) {
			for (const automation of holds[0].automations) {
				await assFileObj.automation(automation.target, automation.script, automation.withOrigin);
			}
		}
		const assText = assFileObj.toText(true);
		const assFile = new File([new Blob(["\uFEFF" + assText], { type: "text/plain;charset=utf-8" })], toConvert.filename);
		const assUrl = URL.from(assFile);
		toConvert.a.setAttribute("data-ass", assUrl);
		if (isMobile) {
			try {
				// 폰에서 .ass 파일이 .ass.txt로 받아지는 것 방지
				toConvert.subA.href = `data:application/x-download;base64,${new Uint8Array(await assFile.arrayBuffer()).toBase64()}`;
			} catch (e) {
				toConvert.subA.href = assUrl;
			}
		} else {
			toConvert.subA.href = assUrl;
		}
		toConvert.subA.classList.remove("processing");
	}
	setTimeout(() => { convert(i + 1); });
}
async function unzip(zipFile) {
	let result = false;
	try {
		winPNG.classList.add("progress");
		
		viewFileList.innerHTML = "";
		viewFileList.style.minWidth = "";
		
		const zip = await JSZip.loadAsync(zipFile);
		toConverts = [];
		let converted = 0;
		
		const paths = [];
		for (let path in zip.files) {
			paths.push(path);
		}
		paths.sort((path1, path2) => {
			return compare(path1, path2);
		});
		for (let i = 0; i < paths.length; i++) {
			const file = zip.files[paths[i]];
			if (file.dir) continue;
			
			const result = await addFile({ path: file.name, binary: await file.async("uint8array") });
			toConverts.push(...result.toConverts);
			if (result.converted) converted++;
		}
		convert(0);
		
		resizeViewFileList();
		if (converted == 0) {
			isPureZip = true;
		}
		
		winPNG.classList.add("open");
		result = true;
		
	} catch (e) {
		console.error(e);
	}
	winPNG.classList.remove("progress");
	return result;
}
async function setOne(file, filename=null) {
	try {
		winPNG.classList.add("progress");
		
		viewFileList.innerHTML = "";
		viewFileList.style.minWidth = "";
		
		const result = await addFile({ path: filename ? filename : (file.name ? file.name : "unknown"), binary: new Uint8Array(await file.arrayBuffer()) });
		toConverts = result.toConverts;
		convert(0);
		
		resizeViewFileList();
		
		winPNG.classList.add("open");
		
	} catch (e) {
		console.error(e);
	}
	winPNG.classList.remove("progress");
}
function resizeViewFileList() {
	// <li> 좌우폭 가장 넓은 것에 맞춰 모두 확장
	let targetWidth = 0;
	const lis = [];
	[...viewFileList.children].forEach((li) => {
		let liWidth = 3; // 소수점 넘치는 경우가 있어서 여유 추가
		li.childNodes.forEach((item) => {
			liWidth += item.getBoundingClientRect().width;
		});
		targetWidth = Math.max(targetWidth, liWidth);
		lis.push({ a: li.querySelector("a.file"), width: liWidth });
	});
	viewFileList.style.minWidth = targetWidth + "px";
	
	// 확장된 만큼 <a> 태그 좌우폭도 확장
	lis.forEach((li) => {
		li.a.style.width = `${ li.a.clientWidth + targetWidth - li.width }px`;
	});
}
function compare(path1, path2) {
	const index1 = path1.indexOf("/");
	const index2 = path2.indexOf("/");
	if (index1 < 0) {
		if (index2 < 0) {
			// 파일끼리 대소문자 무시하고 비교
			return (path1.toUpperCase() < path2.toUpperCase()) ? -1 : 1;
		} else {
			// Java 버전과 달리 폴더보다 파일이 먼저 보이게 함
			return -1;
		}
	} else {
		if (index2 < 0) {
			// Java 버전과 달리 폴더보다 파일이 먼저 보이게 함
			return 1;
		} else {
			const dir1 = path1.substring(0, index1);
			const dir2 = path2.substring(0, index2);
			if (dir1 == dir2) {
				// 같은 폴더면 하위 내용물 비교
				return compare(path1.substring(index1 + 1), path2.substring(index2 + 1));
			} else {
				// 폴더끼리 대소문자 무시하고 비교
				return (dir1.toUpperCase() < dir2.toUpperCase()) ? -1 : 1;
			}
		}
	}
}
async function addFile(cont) {
	const result = { toConverts: [], converted: false };
	
	const path = cont.path.split("/");
	const filename = path[path.length - 1];
	
	const li = document.createElement("li");
	
	const labelDir = document.createElement("span");
	labelDir.classList.add("dir");
	labelDir.innerText = cont.path.substring(0, cont.path.lastIndexOf('/') + 1);
	
	const file = new File([cont.binary], filename);
	const a = document.createElement("a");
	a.classList.add("file");
	a.setAttribute("data-href", a.href = URL.from(file));
	a.download = a.innerText = filename;
	
	li.append(labelDir);
	li.append(a);
	viewFileList.append(li);
	
	let type = "";
	const extIndex = filename.lastIndexOf(".") + 1;
	const ext = filename.substring(extIndex).toLowerCase();
	switch (ext) {
		case "png":
		case "bmp":
		case "gif":
		case "jpg":
		case "jpeg":
		case "exif":
		case "tiff":
		case "ico":
		case "cur":
		case "svg":
		case "svgz":
		case "webp":
			a.classList.add(type = "image");
			break;
		case "smi":
		case "sami": {
			// Jamaker 주석 제거 기능
			const orig = (await file.text()).trim();
			let text = orig;
			text = text.split("\n</SAMI>")[0] + "\n</SAMI>";
			{	const parts = text.split("\n<!-- End=");
				for (let i = 1; i < parts.length; i++) {
					parts[i] = parts[i].split("-->").slice(1).join("-->");
				}
				text = parts.join("");
			}
			{	const parts = text.split("\n<!-- ASS");
				for (let i = 1; i < parts.length; i++) {
					parts[i] = parts[i].split("-->").slice(1).join("-->");
				}
				text = parts.join("");
			}
			if (orig != text) {
				const clearedFile = new File([new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" })], filename);
				const clearedUrl = URL.from(clearedFile);
				a.setAttribute("data-cleared", clearedUrl);
				result.converted = true;
				
				if (cbJamaker.checked) {
					a.href = clearedUrl;
				}
			}
		}
		case "jmk": {
			// jmk/smi -> smi/ass/srt 변환 기능
			const holds = SmiFile.textToHolds(await file.text());
			if (holds[0].fs) {
				const match = /<sami( [^>]*)*>/gi.exec(holds[0].text);
				
				let withSmi = false;
				let withSrt = false;
				let withAss = false;
				
				if (match && match[1]) {
					const attrs = match[1].toUpperCase().split(" ");
					attrs.forEach((attr) => {
						if (attr == "SMI") {
							withSmi = true;
						} else if (attr == "SRT") {
							withSrt = true;
						} else if (attr == "ASS") {
							withAss = true;
						}
					});
				}
				
				if (withSmi) {
					const smiFilename = filename.substring(0, extIndex) + "smi";
					const smiA = document.createElement("a");
					smiA.classList.add("processing");
					smiA.href = "javascript:vAlert('파일 생성 중입니다.')";
					smiA.download = smiFilename;
					smiA.innerText = "[SMI] ";
					a.before(smiA);
					result.toConverts.push({ type: "smi", a: a, subA: smiA, holds: holds, filename: smiFilename });
					result.converted = true;
				}
				if (withAss) {
					const assFilename = filename.substring(0, extIndex) + "ass";
					const assA = document.createElement("a");
					assA.classList.add("processing");
					assA.href = "javascript:vAlert('파일 생성 중입니다.')";
					assA.download = assFilename;
					assA.innerText = "[ASS] ";
					a.before(assA);
					result.toConverts.push({ type: "ass", a: a, subA: assA, holds: holds, filename: assFilename });
					result.converted = true;
				}
				if (ext == "jmk" && (withSmi || withAss)) {
					// JMK 원본 다운로드는 ZIP 다운로드에서만 제공
					a.removeAttribute("href");
				}
				if (withSmi || withAss) {
					areaSettingZip.style.display = "block";
				}
			}
			a.classList.add(type = "text");
			break;
		}
		case "ass":
			if (isMobile) {
				try {
					// 폰에서 .ass 파일이 .ass.txt로 받아지는 것 방지
					a.href = `data:application/x-download;base64,${new Uint8Array(await assFile.arrayBuffer()).toBase64()}`;
				} catch (e) { }
			}
		case "srt":
		case "txt":
		case "xml":
		case "html":
		case "js":
		case "css":
		case "ts":
		case "json":
		case "java":
		case "cs":
		case "cpp":
		case "jsp":
		case "asp":
		case "php":
		case "bat":
		case "sh":
		case "log":
			a.classList.add(type = "text");
			break;
	}
	
	if (type) {
		const labelPreview = document.createElement("span");
		labelPreview.classList.add("preview");
		labelPreview.innerText = "[미리보기]";
		li.append(labelPreview);
	}
	
	return result;
}
function showTargetImage(bmp) {
	ivTarget.innerHTML = "";
	if (bmp == null) {
		const comment = document.createElement("div");
		comment.id = "comment";
		comment.append("입력 이미지 없이 생성한");
		comment.append(document.createElement("br"));
		comment.append("이미지입니다.");
		ivTarget.append(comment);
		return;
	}
	ivTarget.append(bmp.update().canvas);
	let height = ivTarget.clientHeight;
	let ratio = height / bmp.height;
	let width = bmp.width * ratio;
	if (width > ivTarget.clientWidth) {
		width = ivTarget.clientWidth;
		ratio = width / bmp.width;
		height = bmp.height * ratio;
	}
	bmp.canvas.style.width = width + "px";
	bmp.canvas.style.height = height + "px";
	bmp.canvas.style.margin = (-height / 2) + "px " + (-width / 2) + "px";
}
window.downloadZip = function() {
	const lis = [...document.getElementById("viewFileList").children];
	if (!lis.length) {
		alert("PNG 파일을 열지 않았습니다.");
		return;
	}
	if (toConverts.length) {
		vAlert("파일 생성이 끝나지 않았습니다.");
		return;
	}
	
	if (isPureZip) {
		const a = document.createElement("a");
		a.href = inputUrl.value;
		a.download = zipFileName ? zipFileName : ("WinPNG_" + new Date().getTime() + ".zip");
		a.click();
		a.remove();
		return;
	}
	
	const priority = winPNG.querySelector("form").priority.value;
	
	// jszip timezone 보정 안 됨
	const now = new Date();
	now.setTime(now.getTime() - (now.getTimezoneOffset() * 60000));
	const opt = { date: now };
	
	const zip = new JSZip();
	lis.forEach((li) => {
		const spans = li.children;
		const a = li.querySelector("a.file");
		let name = li.querySelector("span.dir").innerText + a.innerText;
		
		let completed = false;
		const extIndex = name.lastIndexOf(".") + 1;
		const ext = name.substring(extIndex).toLowerCase();
		if (ext == "jmk") {
			if (priority == "smi" || priority == "all") {
				const href = a.getAttribute("data-smi");
				if (href) {
					// 우선순위 SMI 변환 존재
					zip.file(name.substring(0, extIndex) + "smi", URL.files[href], opt);
					completed = (priority == "smi");
				} else if (priority == "smi") {
					// 우선순위 SMI 변환 없는데 ASS 변환 있으면 대체재로 넣음
					const href = a.getAttribute("data-ass");
					if (href) {
						zip.file(name.substring(0, extIndex) + "ass", URL.files[href], opt);
						completed = true;
					}
				}
			}
			if (!completed && (priority == "ass" || priority == "all")) {
				const href = a.getAttribute("data-ass");
				if (href) {
					// 우선순위 ASS 변환 존재
					zip.file(name.substring(0, extIndex) + "ass", URL.files[href], opt);
					completed = (priority == "ass");
				} else if (priority == "ass") {
					// 우선순위 ASS 변환 없는데 SMI 변환 있으면 대체재로 넣음
					const href = a.getAttribute("data-smi");
					if (href) {
						zip.file(name.substring(0, extIndex) + "smi", URL.files[href], opt);
						completed = true;
					}
				}
			}
		} else if (ext == "smi") {
			if (priority == "ass" || priority == "all") {
				const href = a.getAttribute("data-ass");
				if (href) {
					// 우선순위 ASS 변환 존재
					zip.file(name.substring(0, extIndex) + "ass", URL.files[href], opt);
					completed = (priority == "ass");
				}
			}
		}
		if (!completed) {
			// 원본 파일 마저 추가해야 하는 경우
			let href = a.href;
			if (!href || href.startsWith("data:application/x-download;base64,")) {
				href = a.getAttribute("data-href");
			}
			if (href) zip.file(name, URL.files[href], opt);
		}
	});
	zip.generateAsync({ type: "blob" }).then((blob) => {
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = "WinPNG_" + new Date().getTime() + ".zip";
		a.click();
		a.remove();
	});
}

window.parse = function() {
	try {
		const url = inputUrl.value;
		URL.clear(url.startsWith("blob:") ? url : null);
		input.src = url;
	} catch (e) {
		console.debug(e);
	}
	return false;
}
async function paste(e) {
	if (e.clipboardData.files.length) {
		e.preventDefault();
		inputUrl.value = input.src = URL.reset(e.clipboardData.files[0]);
	} else {
		inputUrl.value = "";
		inputUrl.focus();
	}
}
async function dropUrl(url) {
	try {
		winPNG.classList.add("progress");
		isPureZip = false;
		
		let response = null;
		try {
			response = await fetch(url);
		} catch (e) {
			console.log(e);
		}
		if (!response) {
			response = await fetch(url + (url.indexOf("?")<0 ? "?" : "") + "&_=" + Math.random(), {
					method: "GET"
				,	mdoe: "CORS"
			});
		}
		const file = await response.blob();
		
		switch (file.type) {
			case "image/png":
			case "image/bmp": {
				inputUrl.value = input.src = URL.reset(file);
				break;
			}
			case "application/zip":
			case "application/octet-stream": {
				ivTarget.innerHTML = "";
				const comment = document.createElement("div");
				comment.id = "comment";
				comment.append("ZIP 파일입니다.");
				ivTarget.append(comment);
				inputUrl.value = URL.reset(file);
				if (await unzip(file)) {
					if (file.name) {
						zipFileName = file.name;
					} else {
						const disposition = response.headers.get('Content-Disposition');
						if (disposition) {
							const match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
							if (match && match[1]) {
								zipFileName = decodeURIComponent(match[1]);
							} else {
								const match = disposition.match(/filename="?([^";]+)"?/i);
								if (match && match[1]) {
									zipFileName = decodeURIComponent(match[1]);
								}
							}
						}
					}
				} else {
					let filename = url.split('?')[0].split('/');
					filename = decodeURIComponent(filename[filename.length - 1]);
					comment.innerText = "단일 파일입니다.";
					setOne(file, filename);
				}
			}
			default: {
				winPNG.classList.remove("progress");
			}
		}
	} catch (e) {
		console.log(e);
		winPNG.classList.remove("progress");
		alert("CORS 문제 발생\n다른 방식으로 시도하세요.");
	}
}

async function onload() {
	const btn = document.getElementById("toggleWinPNG");
	btn.addEventListener("click", () => {
		if (winPNG.classList.contains("on")) {
			winPNG.classList.remove("on");
			winPNG.classList.remove("open");
		} else {
			winPNG.classList.add("on");
		}
	});
	
	initialSetting();
	
	inputUrl = document.getElementById("inputUrl");
	ivTarget = document.getElementById("ivTarget");
	areaSettingZip = document.getElementById("areaSettingZip");
	viewFileList = document.getElementById("viewFileList");
	previewWindow = document.getElementById("previewWindow");
	alertLayer = document.getElementById("alertLayer");
	
	// 포커스 상관없이 붙여넣기 이벤트 동작
	document.addEventListener("paste", paste);
	
	function openFile(file) {
		winPNG.classList.add("progress");
		isPureZip = false;
		
		const ext = file.name.substring(file.name.length - 4);
		switch (ext.toLowerCase()) {
			case ".png":
			case ".bmp": {
				inputUrl.value = input.src = URL.reset(file);
				break;
			}
			case ".zip": {
				ivTarget.innerHTML = "";
				const comment = document.createElement("div");
				comment.id = "comment";
				comment.append("ZIP 파일입니다.");
				ivTarget.append(comment);
				inputUrl.value = URL.reset(file);
				zipFileName = file.name;
				unzip(file);
				break;
			}
			default: {
				ivTarget.innerHTML = "";
				const comment = document.createElement("div");
				comment.id = "comment";
				comment.append("단일 파일입니다.");
				ivTarget.append(comment);
				inputUrl.value = URL.reset(file);
				setOne(file);
			}
		}
	}
	
	{	// 파일 열기
		const inputFile = document.createElement("input");
		inputFile.type = "file";
		inputFile.addEventListener("change", (e) => {
			if (inputFile.files.length) {
				openFile(inputFile.files[0]);
			}
		});
		document.getElementById("btnOpenFile").addEventListener("click", async () => {
			inputFile.click();
		});
	}
	
	{	// 이미지 드래그해서 열기
		const cover = document.createElement("div");
		winPNG.querySelector("form").append(cover);
		cover.style.position = "absolute";
		cover.style.top = 0;
		cover.style.left = 0;
		cover.style.right = 0;
		cover.style.bottom = 0;
		cover.style.background = "rgba(127,127,127,0.1)";
		cover.style.display = "none";
		
		document.addEventListener("dragenter", (e) => {
			e.preventDefault();
			cover.style.display = "";
		});
		cover.addEventListener("dragleave", (e) => {
			e.preventDefault();
			cover.style.display = "none";
		});
		cover.addEventListener("dragover", (e) => {
			e.preventDefault();
		});
		cover.addEventListener("drop", async (e) => {
			e.preventDefault();
			cover.style.display = "none";
			if (e.dataTransfer) {
				if (e.dataTransfer.files && e.dataTransfer.files.length) {
					openFile(e.dataTransfer.files[0]);
					
				} else if (e.dataTransfer.items && e.dataTransfer.items.length) {
					let urlItem = null;
					[...e.dataTransfer.items].forEach((item) => {
						if (item.kind == "string" && item.type == "text/uri-list") {
							urlItem = item;
						}
					});
					if (urlItem) {
						urlItem.getAsString(dropUrl);
					} else {
						alert("이미지 드래그에 실패했습니다.\n지원되지 않는 환경이면 이미지 복사-붙여넣기로 시도하시기 바랍니다.");
					}
				}
			}
		});
		cover.addEventListener("click", (e) => {
			e.preventDefault();
			cover.style.display = "none";
		});
		
		// 버튼에 드래그 지원
		btn.addEventListener("dragenter", (e) => {
			e.preventDefault();
		});
		btn.addEventListener("dragover", (e) => {
			e.preventDefault();
		});
		btn.addEventListener("drop", (e) => {
			e.preventDefault();
			if (!winPNG.classList.contains("on")) {
				winPNG.classList.add("on");
			}
			cover.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: e.dataTransfer }));
		});
		
		// 이미지 클릭으로 열기
		document.getElementById("content").addEventListener("click", (e) => {
			const img = e.target.closest("img");
			if (img) {
				if (img.src.split("?")[0].toLowerCase().endsWith(".png")) {
					e.preventDefault();
					if (!winPNG.classList.contains("on")) {
						winPNG.classList.add("on");
					}
					dropUrl(img.src);
				}
			}
		});
		
		// zip 파일 뷰어로 열기
		document.addEventListener("click", (e) => {
			const a = e.target.closest("a");
			if (a && a.href && a.href.endsWith(".zip")) {
				e.preventDefault();
				if (!winPNG.classList.contains("on")) {
					winPNG.classList.add("on");
				}
				dropUrl(a.href);
			}
		});
	}
	
	{	// 미리보기
		function addEL(els, en, selector, handler) {
			if (!Array.isArray(els)) {
				els = [els];
			}
			els.forEach((el) => {
				const wrapperHandler = handler
				?	(e) => {
						if (!e.target) return;
						const child = e.target.closest(selector);
						if (child) {
							handler.call(child, e);
						}
					}
				:	(e) => {
						selector.call(el, e);
					}
				;
				en.replace(" ", ",").split(",").forEach((e) => {
					el.addEventListener(e.trim(), wrapperHandler);
				});
			});
		}
		const previewContent  = document.getElementById("previewContent");
		const previewSelector = document.getElementById("previewSelector");
		addEL(viewFileList, "click", "span.preview", async (e) => {
			e.preventDefault();
			
			const li = e.srcElement.parentElement;
			const a = li.querySelector("a.file");
			let url = a.href;
			if (!url || url.startsWith("data:application/x-download;base64,")) {
				url = a.getAttribute("data-href");
			}
			
			previewContent.innerHTML = "";
			if (a.classList.contains("text")) {
				let withSelector = false;
				const radioJmk = previewSelector.querySelector("input[value=jmk]");
				const radioSmi = previewSelector.querySelector("input[value=smi]");
				const radioAss = previewSelector.querySelector("input[value=ass]");
				
				const filename = a.innerText;
				const extIndex = filename.lastIndexOf(".") + 1;
				const ext = filename.substring(extIndex).toLowerCase();
				
				switch (ext) {
					case "jmk": {
						const smi = a.getAttribute("data-smi");
						const ass = a.getAttribute("data-ass");
						
						if (withSelector = (smi || ass)) {
							radioJmk.parentElement.style.display = "";
							radioJmk.setAttribute("data-url", url);
							if (smi) {
								radioSmi.parentElement.style.display = "";
								radioSmi.setAttribute("data-url", a.getAttribute("data-smi"));
							} else {
								radioSmi.parentElement.style.display = "none";
							}
							if (ass) {
								radioAss.parentElement.style.display = "";
								radioAss.setAttribute("data-url", a.getAttribute("data-ass"));
							} else {
								radioAss.parentElement.style.display = "none";
							}
							radioJmk.click();
							withSelector = true;
						}
						break;
					}
					case "smi": {
						const ass = a.getAttribute("data-ass");
						if (withSelector = !!ass) {
							radioJmk.parentElement.style.display = "none";
							radioSmi.parentElement.style.display = "";
							radioSmi.setAttribute("data-url", a.getAttribute("data-href"));
							radioAss.parentElement.style.display = "";
							radioAss.setAttribute("data-url", a.getAttribute("data-ass"));
							radioSmi.click();
							withSelector = true;
						}
						break;
					}
					default: {
						withSelector = false;
					}
				}
				if (withSelector) {
					previewSelector.style.visibility = "visible";
				} else {
					previewContent.innerText = (await URL.files[url].text()).replaceAll("​", "|");
					previewSelector.style.visibility = "hidden";
				}
				previewWindow.showModal();
				previewContent.focus();
			} else if (a.classList.contains("image")) {
				previewSelector.style.visibility = "hidden";
				const img = new Image();
				img.src = url;
				previewContent.append(img);
				previewWindow.showModal();
				previewContent.focus();
			}
			previewContent.scrollTo(0,0);
		});
		addEL(previewSelector, "click", "input", async (e) => {
			const url = e.srcElement.getAttribute("data-url");
			previewContent.innerText = (await URL.files[url].text()).replaceAll("​", "|");
		});
		document.getElementById("btnClosePreview").addEventListener("click", (e) => {
			previewWindow.close();
		});
		document.addEventListener("keydown", (e) => {
			switch (e.key) {
				case "Escape": {
					if (previewWindow.open) {
						// 미리보기 닫기
					} else {
						// 뷰어 닫기
						winPNG.classList.remove("on");
					}
					break;
				}
				case "v":
				case "V": {
					if (e.target.closest("textarea")) return;
					if (e.target.closest("input[type=text]")) return;
					// 뷰어 열기
					winPNG.classList.add("on");
					break;
				}
			}
		});
		
		const form = winPNG.querySelector("form");
		cbJamaker = document.getElementById("cbJamaker");
		form.addEventListener("click", (e) => {
			if (e.target.closest("#cbJamaker")) {
				if (cbJamaker.checked) {
					[...viewFileList.children].forEach((li) => {
						const a = li.querySelector("a.file");
						if (!a.download.endsWith(".smi")) return;
						const cleared = a.getAttribute("data-cleared");
						if (cleared) {
							a.href = cleared;
						}
					});
				} else {
					[...viewFileList.children].forEach((li) => {
						const a = li.querySelector("a.file");
						if (!a.download.endsWith(".smi")) return;
						a.href = a.getAttribute("data-href");
					});
				}
				document.cookie = `cbJamaker=${cbJamaker.checked}; path=/;`;
				
			} else if (e.target.closest("input[name=priority]")) {
				document.cookie = "priority=" + form.priority.value;
			}
		});
		
		document.cookie.split(";").forEach((cookie) => {
			cookie = cookie.trim().split("=");
			if (cookie[0] == "cbJamaker") {
				cbJamaker.checked = (cookie[1] == "true");
			} else if (cookie[0] == "priority") {
				form.priority.value = cookie[1];
			}
		});
	}
	
	{	// 자체 alert
		let focused = null;
		window.vAlert = function(msg) {
			focused = document.activeElement;
			document.getElementById("alertContent").innerText = msg;
			alertLayer.style.display = "block";
			document.getElementById("btnCloseAlert").focus();
		}
		alertLayer.addEventListener("click", (e) => {
			if (e.target.closest("#alertWindow") && !e.target.closest("#btnCloseAlert")) {
				document.getElementById("btnCloseAlert").focus();
				return;
			}
			alertLayer.style.display = "";
			focused?.focus();
		});
		document.getElementById("btnCloseAlert").addEventListener("keydown", (e) => {
			e.stopPropagation();
			alertLayer.style.display = "";
			focused?.focus();
		});
		
		viewFileList.addEventListener("click", (e) => {
			const a = e.target.closest("a.file");
			if (a && !a.href) {
				vAlert("왼쪽의 변환 결과를 받으시기 바랍니다.");
			}
		});
	}
	
	if (location.search.length) {
		const params = location.search.substring(1).split("&");
		for (let i = 0; i < params.length; i++) {
			if (params[i].startsWith("url=")) {
				inputUrl.value = decodeURIComponent(params[i].substring(4));
				parse();
				break;
			}
			if (params[i].startsWith("ref") && document.referrer) {
				inputUrl.value = document.referrer;
				parse();
				break;
			}
		}
	}
	
	// 로딩 끝난 후 버튼에 transition 걸어줌
	setTimeout(() => {
		document.getElementById("toggleWinPNG").classList.remove("initial");
	}, 100);
}

window.addEventListener("load", () => {
	setTimeout(() => {
		const link = document.createElement("link");
		link.rel = "stylesheet";
		link.href = new URL("./Viewer.css?261117", import.meta.url).href;
		document.head.append(link);
		
		// 사이드바 뷰 구성
		winPNG = document.createElement("div");
		winPNG.id = "winPNG";
		winPNG.innerHTML
			=	'<div id="toggleWinPNG" class="initial"></div>'
			+	'<div id="externalFrame"><div>↑ 이미지 길게 터치 후 복사<br />↓ URL란에 길게 터치 후 붙여넣기</div></div>'
			+	'<form onsubmit="return parse();">'
			+		'<fieldset>'
			+			'<label for="inputUrl">URL:</label>'
			+			'<input type="text" id="inputUrl" autocomplete="off" />'
			+			'<button type="submit">열기</button>'
			+			'<button type="button" id="btnOpenFile">파일 열기</button>'
			+		'</fieldset>'
			+		'<div id="ivTarget">'
			+			'<div id="comment">이미지를 드래그하거나<br />Ctrl+V 하셔도 됩니다.</div>'
			+		'</div>'
			+		'<div id="introWinPNG"><a href="https://github.com/harnenim/WinPNG">[WinPNG 알아보기]</a></div>'
			+		'<div id="areaSettingZip" title="ZIP 파일에 포함할 파일 우선순위">ZIP 포함 우선순위<br />'
			+			'<label><input type="radio" name="priority" value="all" checked />모두</label>'
			+			'<label><input type="radio" name="priority" value="smi" />SMI</label>'
			+			'<label><input type="radio" name="priority" value="ass" />ASS</label>'
			+		'</div>'
			+		'<div id="areaSetting">'
			+			'<label title="MPC-HC, VLC 등 smi 파일의 주석이 노출되는 플레이어를 이용하는 경우에 필요합니다."><input type="checkbox" id="cbJamaker" checked> .smi 내 Jamaker용 주석 제거</label>'
			+			'<a href="javascript:downloadZip()">[ZIP으로 받기]</a>'
			+		'</div>'
			+		'<div id="areaFileList">'
			+			'<div id="viewFileList"></div>'
			+		'</div>'
			+		'<dialog id="previewWindow">'
			+			'<div id="previewSelector">'
			+			'	<label><input type="radio" name="type" value="jmk" accesskey="z" />JMK</label>'
			+			'	<label><input type="radio" name="type" value="smi" accesskey="s" />SMI</label>'
			+			'	<label><input type="radio" name="type" value="ass" accesskey="a" />ASS</label>'
			+			'</div>'
			+			'<div id="previewContent" tabindex="0"></div>'
			+			'<button type="button" id="btnClosePreview">×</button>'
			+		'</dialog>'
			+		'<div id="alertLayer">'
			+			'<div id="alertWindow">'
			+				'<div id="alertContent">Alert 메시지</div>'
			+				'<button type="button" id="btnCloseAlert">확인</button>'
			+			'</div>'
			+		'</div>'
			+		'<div id="winPNGprogress"><div class="spinner"></div></div>'
			+	'</form>';
		document.body.append(winPNG);
		
		onload();
	}, 1);
});
