// from Johap.cs

window.Johap = {
	cho_ : "ᄀᄁᄂᄃᄄᄅᄆᄇᄈᄉᄊᄋᄌᄍᄎᄏᄐᄑᄒ"
,	jung : "ᅡᅢᅣᅤᅥᅦᅧᅨᅩᅪᅫᅬᅭᅮᅯᅰᅱᅲᅳᅴᅵ"
,	jong : "　ᆨᆩᆪᆫᆬᆭᆮᆯᆰᆱᆲᆳᆴᆵᆶᆷᆸᆹᆺᆻᆼᆽᆾᆿᇀᇁᇂ"
	
,	toJohap: function(origin) {
		const result = [];
		
		for (let i = 0; i < origin.length; i++) {
			const c = origin[i];
			
			if (c >= '가' && c <= '힣')
			{
				const cCho_ = Math.floor((c.charCodeAt() - 44032) / 588);
				const cJung = Math.floor((c.charCodeAt() - 44032) / 28) % 21;
				const cJong = ((c.charCodeAt() - 44032) % 28);
				
				if (cJong > 0) {
					result.push(Johap.cho_[cCho_]);
					result.push(Johap.jung[cJung]);
					result.push(Johap.jong[cJong]);
				} else {
					result.push(Johap.cho_[cCho_]);
					result.push(Johap.jung[cJung]);
				}
			} else {
				result.push(c);
			}
		}
		
		return result;
	}
}

setTimeout(() => { // 생성자 선언보다 나중에 돌아야 함
	Typing.Mode =
	{	character: 0
	,	typewriter: 1
	,	keyboard: 2
	,	toString: ["character", "typewriter", "keyboard"]
	}
	Typing.Cursor =
	{	invisible: 0
	,	visible: 1
	,	hangeul: 2
	,	toString: ["invisible", "visible", "hangeul"]
	}
	Typing.toType = (origin, mode, cursor) => {
		return Typing.toTypeWithCursor(origin, mode, cursor);
	}
	Typing.toTypeCharacter = (johap) => {
		const result = [];
		let mode = null;
		let cs = "";
		for (let i = 0; i < johap.length; i++) {
			const c = johap[i];
			switch (mode) {
				case ' ': {
					if (c == ' ' || c == '\t' || c == '\n' || c == '​' || c == '　') {
						cs += c;
					} else if (c == '&') {
						cs += c;
						mode = '&';
					} else if (c == '<') {
						cs += c;
						mode = '<';
					} else {
						// 공백문자는 프레임 차지하지 않는 방향으로
						/*
						result.push(cs);
						cs = "";
						mode = null;
						result.push(c);
						*/
						result.push(cs + c);
						cs = "";
					}
					break;
				}
				case '&' : {
					if (c == ' ' || c == '\t' || c == '\n' || c == '​' || c == '　') {
						cs += c;
						mode = ' ';
					} else if (c == '&') {
						result.push(cs);
						cs = c;
						mode = '&';
					} else if (c == '<') {
						result.push(cs);
						cs = c;
						mode = '<';
					} else if (c == ';') {
						cs += c;
						// 공백문자는 프레임 차지하지 않는 방향으로
						if (cs != "&nbsp;") {
							result.push(cs);
							cs = "";
						}
						mode = null;
					} else {
						cs += c;
					}
					break;
				}
				case '<' : {
					if (c == '>') {
						result.push(cs);
						cs = "";
						mode = null;
					} else {
						cs += c;
					}
					break;
				}
				default: {
					if (c == ' ' || c == '\t' || c == '\n' || c == '​' || c == '　') {
						cs = c;
						mode = ' ';
					} else if (c == '&') {
						cs = c;
						mode = '&';
					} else if (c == '<') {
						cs = c;
						mode = '<';
					} else {
						result.push(c);
					}
				}
			}
		}
		return result;
	}
	Typing.toTypeTypewriter = (johap) => {
		const result = [];
		for (let i = 0; i < johap.length; i++) {
			const c = johap[i];
			switch (c) {
				case 'ᅪ': result.push('ᅩ'); result.push('ᅡ'); break;
				case 'ᅫ': result.push('ᅩ'); result.push('ᅢ'); break;
				case 'ᅬ': result.push('ᅩ'); result.push('ᅵ'); break;
				case 'ᅯ': result.push('ᅮ'); result.push('ᅥ'); break;
				case 'ᅰ': result.push('ᅮ'); result.push('ᅦ'); break;
				case 'ᅱ': result.push('ᅮ'); result.push('ᅵ'); break;
				case 'ᅴ': result.push('ᅳ'); result.push('ᅵ'); break;
				default: result.push(c); break;
			}
		}
		return result;
	}
	Typing.toTypeKeyboard = (johap) => {
		const result = [];
		for (let i = 0; i < johap.length; i++) {
			const c = johap[i];
			switch (c) {
				case 'ᄀ': result.push('ㄱ'); break;
				case 'ᄁ': result.push('ㄲ'); break;
				case 'ᄂ': result.push('ㄴ'); break;
				case 'ᄃ': result.push('ㄷ'); break;
				case 'ᄄ': result.push('ㄸ'); break;
				case 'ᄅ': result.push('ㄹ'); break;
				case 'ᄆ': result.push('ㅁ'); break;
				case 'ᄇ': result.push('ㅂ'); break;
				case 'ᄈ': result.push('ㅃ'); break;
				case 'ᄉ': result.push('ㅅ'); break;
				case 'ᄊ': result.push('ㅆ'); break;
				case 'ᄋ': result.push('ㅇ'); break;
				case 'ᄌ': result.push('ㅈ'); break;
				case 'ᄍ': result.push('ㅉ'); break;
				case 'ᄎ': result.push('ㅊ'); break;
				case 'ᄏ': result.push('ㅋ'); break;
				case 'ᄐ': result.push('ㅌ'); break;
				case 'ᄑ': result.push('ㅍ'); break;
				case 'ᄒ': result.push('ㅎ'); break;
				case 'ᅡ': result.push('ㅏ'); break;
				case 'ᅢ': result.push('ㅐ'); break;
				case 'ᅣ': result.push('ㅑ'); break;
				case 'ᅤ': result.push('ㅒ'); break;
				case 'ᅥ': result.push('ㅓ'); break;
				case 'ᅦ': result.push('ㅔ'); break;
				case 'ᅧ': result.push('ㅕ'); break;
				case 'ᅨ': result.push('ㅖ'); break;
				case 'ᅩ': result.push('ㅗ'); break;
				case 'ᅪ': result.push('ㅗ'); result.push('ㅏ'); break;
				case 'ᅫ': result.push('ㅗ'); result.push('ㅐ'); break;
				case 'ᅬ': result.push('ㅗ'); result.push('ㅣ'); break;
				case 'ᅭ': result.push('ㅛ'); break;
				case 'ᅮ': result.push('ㅜ'); break;
				case 'ᅯ': result.push('ㅜ'); result.push('ㅓ'); break;
				case 'ᅰ': result.push('ㅜ'); result.push('ㅔ'); break;
				case 'ᅱ': result.push('ㅜ'); result.push('ㅣ'); break;
				case 'ᅲ': result.push('ㅠ'); break;
				case 'ᅳ': result.push('ㅡ'); break;
				case 'ᅴ': result.push('ㅡ'); result.push('ㅣ'); break;
				case 'ᅵ': result.push('ㅣ'); break;
				case 'ᆨ': result.push('ㄱ'); break;
				case 'ᆩ': result.push('ㄲ'); break;
				case 'ᆪ': result.push('ㄱ'); result.push('ㅅ'); break;
				case 'ᆫ': result.push('ㄴ'); break;
				case 'ᆬ': result.push('ㄴ'); result.push('ㅈ'); break;
				case 'ᆭ': result.push('ㄴ'); result.push('ㅎ'); break;
				case 'ᆮ': result.push('ㄷ'); break;
				case 'ᆯ': result.push('ㄹ'); break;
				case 'ᆰ': result.push('ㄹ'); result.push('ㄱ'); break;
				case 'ᆱ': result.push('ㄹ'); result.push('ㅁ'); break;
				case 'ᆲ': result.push('ㄹ'); result.push('ㅂ'); break;
				case 'ᆳ': result.push('ㄹ'); result.push('ㅅ'); break;
				case 'ᆴ': result.push('ㄹ'); result.push('ㅌ'); break;
				case 'ᆵ': result.push('ㄹ'); result.push('ㅍ'); break;
				case 'ᆶ': result.push('ㄹ'); result.push('ㅎ'); break;
				case 'ᆷ': result.push('ㅁ'); break;
				case 'ᆸ': result.push('ㅂ'); break;
				case 'ᆹ': result.push('ㅂ'); result.push('ㅅ'); break;
				case 'ᆺ': result.push('ㅅ'); break;
				case 'ᆻ': result.push('ㅆ'); break;
				case 'ᆼ': result.push('ㅇ'); break;
				case 'ᆽ': result.push('ㅈ'); break;
				case 'ᆾ': result.push('ㅊ'); break;
				case 'ᆿ': result.push('ㅋ'); break;
				case 'ᇀ': result.push('ㅌ'); break;
				case 'ᇁ': result.push('ㅍ'); break;
				case 'ᇂ': result.push('ㅎ'); break;
				case 'ㄳ': result.push('ㄱ'); result.push('ㅅ'); break;
				case 'ㄵ': result.push('ㄴ'); result.push('ㅈ'); break;
				case 'ㄶ': result.push('ㄴ'); result.push('ㅎ'); break;
				case 'ㄺ': result.push('ㄹ'); result.push('ㄱ'); break;
				case 'ㄻ': result.push('ㄹ'); result.push('ㅁ'); break;
				case 'ㄼ': result.push('ㄹ'); result.push('ㅂ'); break;
				case 'ㄽ': result.push('ㄹ'); result.push('ㅅ'); break;
				case 'ㄿ': result.push('ㄹ'); result.push('ㅍ'); break;
				case 'ㄾ': result.push('ㄹ'); result.push('ㅌ'); break;
				case 'ㅀ': result.push('ㄹ'); result.push('ㅎ'); break;
				case 'ㅄ': result.push('ㅂ'); result.push('ㅅ'); break;
				default: result.push(c); break;
			}
		}
		return result;
	}
	
	Typing.toTypeWithCursor = (origin, mode, cursor) => {
		const result = [];
		let type = origin;
		switch (mode) {
			case Typing.Mode.character: {
				type = Typing.toTypeCharacter(origin);
				break;
			}
			case Typing.Mode.typewriter: {
				type = Johap.toJohap(origin);
				break;
			}
			case Typing.Mode.keyboard: {
				type = Typing.toTypeKeyboard(Johap.toJohap(origin));
				break;
			}
		}
		
		const typing = new Typing(mode, cursor);
		if ((cursor != Typing.Cursor.invisible) || (mode == Typing.Mode.keyboard)) {
			result.push(typing.out());
		}
		for (let i = 0; i < type.length; i++) {
			typing.type(type[i]);
			result.push(typing.out());
		}
		return result;
	}
	
	Typing.cho = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
	Typing.nCho = (c) => {
		switch (c) {
			case 'ㄱ': return 0;
			case 'ㄲ': return 1;
			case 'ㄴ': return 2;
			case 'ㄷ': return 3;
			case 'ㄸ': return 4;
			case 'ㄹ': return 5;
			case 'ㅁ': return 6;
			case 'ㅂ': return 7;
			case 'ㅃ': return 8;
			case 'ㅅ': return 9;
			case 'ㅆ': return 10;
			case 'ㅇ': return 11;
			case 'ㅈ': return 12;
			case 'ㅉ': return 13;
			case 'ㅊ': return 14;
			case 'ㅋ': return 15;
			case 'ㅌ': return 16;
			case 'ㅍ': return 17;
			case 'ㅎ': return 18;
		}
		return 0;
	}
	Typing.nJong = (c) => {
		switch (c) {
//			case '　' : return 0;
			case 'ㄱ': return 1;
			case 'ㄲ': return 2;
			case 'ㄳ': return 3;
			case 'ㄴ': return 4;
			case 'ㄵ': return 5;
			case 'ㄶ': return 6;
			case 'ㄷ': return 7;
			case 'ㄹ': return 8;
			case 'ㄺ': return 9;
			case 'ㄻ': return 10;
			case 'ㄼ': return 11;
			case 'ㄽ': return 12;
			case 'ㄾ': return 13;
			case 'ㄿ': return 14;
			case 'ㅀ': return 15;
			case 'ㅁ': return 16;
			case 'ㅂ': return 17;
			case 'ㅄ': return 18;
			case 'ㅅ': return 19;
			case 'ㅆ': return 20;
			case 'ㅇ': return 21;
			case 'ㅈ': return 22;
			case 'ㅊ': return 23;
			case 'ㅋ': return 24;
			case 'ㅌ': return 25;
			case 'ㅍ': return 26;
			case 'ㅎ': return 27;
		}
		return 0;
	}
});

window.Typing = function(mode, cursor) {
	this.typed = "";
	this.typing = " ";
	this.type = null;
	this.out = null;
	switch (mode) {
		case Typing.Mode.character:
			this.type = this.typeCharacter;
			break;
		case Typing.Mode.typewriter:
			this.type = this.typeTypewriter;
			break;
		case Typing.Mode.keyboard:
			this.type = this.typeKeyboard;
			break;
	}
	switch (cursor) {
		case Typing.Cursor.invisible:
			this.out = this.outputWithNoCursor;
			break;
		case Typing.Cursor.visible:
			this.out = this.outputWithCursor;
			break;
		case Typing.Cursor.hangeul:
			this.out = this.outputWithCursorOnlyHangeul;
			break;
	}
}
Typing.prototype.typeFunc = () => {}; // delegate
Typing.prototype.typeCharacter = function(c) {
	this.typed += c;
}
Typing.prototype.typeTypewriter = function(c) {
	if (c >= 'ᄀ' && c <= 'ᄒ') {
		// 초성
		if (this.typing != ' ') this.typed += this.typing;
		this.typing = c;
	} else if (c >= 'ᅡ' && c <= 'ᅵ') {
		// 중성
		if (this.typing >= 'ᄀ' && this.typing <= 'ᄒ') {
			this.typing = String.fromCharCode(44032/*'가'*/ + ((this.typing.charCodeAt() - 4352/*'ᄀ'*/) * 588) + ((c.charCodeAt() - 4449/*'ᅡ'*/) * 28));
			return;
		}
		
		// 이중중성
		if (this.typing >= '고' && this.typing <= '흐') {
			switch (((this.typing.charCodeAt() - '가'.charCodeAt()) / 28) % 21) {
				case 8: // ('고' - '가') / 28:
					if (c == 'ᅡ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 1); return; }
					if (c == 'ᅢ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 2); return; }
					if (c == 'ᅵ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 3); return; }
					break;
				case 13: // ('구' - '가') / 28:
					if (c == 'ᅥ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 1); return; }
					if (c == 'ᅦ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 2); return; }
					if (c == 'ᅵ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 3); return; }
					break;
				case 18: // ('그' - '가') / 28:
					if (c == 'ᅵ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 1); return; }
					break;
			}
		}
		
		// 이중모음
		switch (this.typing) {
			case 'ᅩ':
				if (c == 'ᅡ') { this.typing = 'ᅪ'; return; }
				if (c == 'ᅢ') { this.typing = 'ᅫ'; return; }
				if (c == 'ㅣ') { this.typing = 'ᅬ'; return; }
				break;
			case 'ᅮ':
				if (c == 'ᅥ') { this.typing = 'ᅯ'; return; }
				if (c == 'ᅦ') { this.typing = 'ᅰ'; return; }
				if (c == 'ᅵ') { this.typing = 'ᅱ'; return; }
				break;
			case 'ᅳ':
				if (c == 'ᅵ') { this.typing = 'ᅴ'; return; }
				break;
		}
		
		if (this.typing != ' ') {
			this.typed += this.typing;
		}
		this.typing = c;
		
	} else if (c >= 'ᆨ' && c <= 'ᇂ') {
		// 종성
		if (this.typing >= '가' && this.typing <= '히' && (this.typing.charCodeAt() % 28 == 16/*'가' % 28*/)) {
			this.typing = String.fromCharCode(this.typing.charCodeAt() + (c.charCodeAt() - 4520/*'ᆨ'*/ + 1));
		} else {
			this.typed += this.typing;
			this.typed += c;
			this.typing = ' ';
		}
	} else {
		if (this.typing != ' ') {
			this.typed += this.typing;
		}
		this.typed += c;
		this.typing = ' ';
	}
}
Typing.prototype.typeKeyboard = function(c) {
	if (c >= 'ㄱ' && c <= 'ㅎ') {
		if (this.typing >= '가' && this.typing <= '히') {
			if (this.typing.charCodeAt() % 28 == 16/*'가' % 28*/) {
				// 종성
				switch (c) {
					case 'ㄱ': this.typing = String.fromCharCode(this.typing.charCodeAt() +  1/*'각' - '가'*/); return;
					case 'ㄲ': this.typing = String.fromCharCode(this.typing.charCodeAt() +  2/*'갂' - '가'*/); return;
					case 'ㄴ': this.typing = String.fromCharCode(this.typing.charCodeAt() +  4/*'간' - '가'*/); return;
					case 'ㄷ': this.typing = String.fromCharCode(this.typing.charCodeAt() +  7/*'갇' - '가'*/); return;
					case 'ㄹ': this.typing = String.fromCharCode(this.typing.charCodeAt() +  8/*'갈' - '가'*/); return;
					case 'ㅁ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 16/*'감' - '가'*/); return;
					case 'ㅂ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 17/*'갑' - '가'*/); return;
					case 'ㅅ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 19/*'갓' - '가'*/); return;
					case 'ㅆ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 20/*'갔' - '가'*/); return;
					case 'ㅇ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 21/*'강' - '가'*/); return;
					case 'ㅈ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 22/*'갖' - '가'*/); return;
					case 'ㅊ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 23/*'갗' - '가'*/); return;
					case 'ㅋ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 24/*'갘' - '가'*/); return;
					case 'ㅌ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 25/*'같' - '가'*/); return;
					case 'ㅍ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 26/*'갚' - '가'*/); return;
					case 'ㅎ': this.typing = String.fromCharCode(this.typing.charCodeAt() + 27/*'갛' - '가'*/); return;
				}
			} else {
				// 이중종성
				switch ((this.typing.charCodeAt() - 44032/*'가'*/) % 28) {
					case 1: // '각' - '가':
						if (c == 'ㅅ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 2); return; } // ㄳ
						break;
					case 4: // '간' - '가':
						if (c == 'ㅈ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 1); return; } // ㄵ
						if (c == 'ㅎ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 2); return; } // ㄶ
						break;
					case 8: // '갈' - '가':
						if (c == 'ㄱ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 1); return; } // ㄺ
						if (c == 'ㅁ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 2); return; } // ㄻ
						if (c == 'ㅂ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 3); return; } // ㄼ
						if (c == 'ㅅ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 4); return; } // ㄽ
						if (c == 'ㅌ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 5); return; } // ㄾ
						if (c == 'ㅍ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 6); return; } // ㄿ
						if (c == 'ㅎ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 7); return; } // ㅀ
						break;
					case 17: // '갑' - '가':
						if (c == 'ㅅ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 1); return; } // ㅄ
						break;
				}
			}
		}
		
		// 이중자음
		switch (this.typing) {
			case 'ㄱ':
				if (c == 'ㅅ') { this.typing = 'ㄳ'; return; }
				break;
			case 'ㄴ':
				if (c == 'ㅈ') { this.typing = 'ㄵ'; return; }
				if (c == 'ㅎ') { this.typing = 'ㄶ'; return; }
				break;
			case 'ㄹ':
				if (c == 'ㄱ') { this.typing = 'ㄺ'; return; }
				if (c == 'ㅁ') { this.typing = 'ㄻ'; return; }
				if (c == 'ㅂ') { this.typing = 'ㄼ'; return; }
				if (c == 'ㅅ') { this.typing = 'ㄽ'; return; }
				if (c == 'ㅌ') { this.typing = 'ㄾ'; return; }
				if (c == 'ㅍ') { this.typing = 'ㄿ'; return; }
				if (c == 'ㅎ') { this.typing = 'ㅀ'; return; }
				break;
		}
		
		// 자음
		if (this.typing != ' ') {
			this.typed += this.typing;
		}
		this.typing = c;
		
	} else if (c >= 'ㅏ' && c <= 'ㅣ') {
		// 중성
		if (this.typing >= 'ㄱ' && this.typing <= 'ㅎ') {
			this.typing = String.fromCharCode(44032/*'가'*/ + (Typing.nCho(this.typing) * 588) + ((c.charCodeAt() - 12623/*'ㅏ'*/) * 28));
			return;
		}
		
		if (this.typing >= '가' && this.typing <= '힣') {
			// 이중중성
			switch (((this.typing.charCodeAt() - 44032/*'가'*/) / 28) % 21) {
				case 8: // ('고' - '가') / 28:
					if (c == 'ㅏ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 1); return; } // ㅘ
					if (c == 'ㅐ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 2); return; } // ㅙ
					if (c == 'ㅣ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 3); return; } // ㅚ
					break;
				case 13: // ('구' - '가') / 28:
					if (c == 'ㅓ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 1); return; } // ㅝ
					if (c == 'ㅔ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 2); return; } // ㅞ
					if (c == 'ㅣ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 3); return; } // ㅟ
					break;
				case 18: // ('그' - '가') / 28:
					if (c == 'ㅣ') { this.typing = String.fromCharCode(this.typing.charCodeAt() + 28 * 1); return; } // ㅢ
					break;
			}
			
			// 앞 글자 종성을 초성으로 가져오기
			switch ((this.typing.charCodeAt() - 44032/*'가'*/) % 28) {
				case  0/*가-가*/: break;
				case  1/*각-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  1); this.typing = String.fromCharCode(44032 + Typing.nCho('ㄱ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  2/*갂-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  2); this.typing = String.fromCharCode(44032 + Typing.nCho('ㄲ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  3/*갃-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  2); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅅ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  4/*간-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  4); this.typing = String.fromCharCode(44032 + Typing.nCho('ㄴ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  5/*갅-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  1); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅈ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  6/*갆-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  2); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅎ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  7/*갇-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  7); this.typing = String.fromCharCode(44032 + Typing.nCho('ㄷ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  8/*갈-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  8); this.typing = String.fromCharCode(44032 + Typing.nCho('ㄹ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case  9/*갉-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  1); this.typing = String.fromCharCode(44032 + Typing.nCho('ㄱ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 10/*갊-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  2); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅁ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 11/*갋-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  3); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅂ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 12/*갌-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  4); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅅ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 13/*갍-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  5); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅌ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 14/*갎-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  6); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅍ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 15/*갏-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  7); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅎ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 16/*감-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 16); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅁ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 17/*갑-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 17); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅂ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 18/*값-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() -  1); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅅ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 19/*갓-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 19); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅅ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 20/*갔-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 20); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅆ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 21/*강-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 21); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅇ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 22/*갖-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 22); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅈ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 23/*갗-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 23); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅊ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 24/*갘-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 24); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅋ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 25/*같-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 25); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅌ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 26/*갚-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 26); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅍ') * 588 + (c.charCodeAt() - 12623) * 28); return;
				case 27/*갛-가*/: this.typed += String.fromCharCode(this.typing.charCodeAt() - 27); this.typing = String.fromCharCode(44032 + Typing.nCho('ㅎ') * 588 + (c.charCodeAt() - 12623) * 28); return;
			}
		}
		
		// 이중모음
		switch (this.typing) {
			case 'ㅗ':
				if (c == 'ㅏ') { this.typing = 'ㅘ'; return; }
				if (c == 'ㅐ') { this.typing = 'ㅙ'; return; }
				if (c == 'ㅣ') { this.typing = 'ㅚ'; return; }
				break;
			case 'ㅜ':
				if (c == 'ㅓ') { this.typing = 'ㅝ'; return; }
				if (c == 'ㅔ') { this.typing = 'ㅞ'; return; }
				if (c == 'ㅣ') { this.typing = 'ㅟ'; return; }
				break;
			case 'ㅡ':
				if (c == 'ㅣ') { this.typing = 'ㅢ'; return; }
				break;
		}
		
		// 모음
		if (this.typing != ' ') {
			this.typed += this.typing;
		}
		this.typing = c;
		
	} else {
		if (this.typing != ' ') this.typed += this.typing;
		this.typed += c;
		this.typing = ' ';
	}
}

Typing.prototype.out = function() {}; // delegate
Typing.prototype.outputWithNoCursor = function() {
	if (this.typing == ' ') {
		return this.typed;
	}
	return this.typed + this.typing;
}
Typing.prototype.outputWithCursor = function() {
	return this.typed + `<U>${this.typing}</U>`;
}
Typing.prototype.outputWithCursorOnlyHangeul = function() {
	if ((this.typing >= 'ㄱ' && this.typing <= 'ㅎ')
	 || (this.typing >= 'ㅏ' && this.typing <= 'ㅣ')
	 || (this.typing >= '가' && this.typing <= '힣')
	 || (this.typing >= 'ᄀ' && this.typing <= 'ᄒ')
	 || (this.typing >= 'ᅡ' && this.typing <= 'ᅵ')
	 || (this.typing >= 'ᆨ' && this.typing <= 'ᇂ')) {
		return this.outputWithCursor();
	} else {
		return this.outputWithNoCursor();
	}
}







window.Subtitle = {
	SyncType:
	{	comment: -1
	,	normal: 0
	,	frame: 1
	,	inner: 2
	,	split: 3
	}
,	_tmp: document.createElement("span")
};
window.htmlToText = function(html, forAss=false) {
	Subtitle._tmp.innerHTML = html;
	let text = Subtitle._tmp.innerText;
	if (forAss) { // ASS 변환용 [TEXT] 등
		const lines = text.split("\\N");
		const realLines = [];
		for (let i = 0; i < lines.length; i++) {
			if (lines[i].replaceAll("​", "").trim().length) {
				realLines.push(lines[i]);
			}
		}
		if (realLines.length > 1) {
			// 여러 줄일 경우 공백줄만 제거하고 공백문자 유지
			text = realLines.join("\\N");
			
		} else {
			// 실질 내용물이 한 줄밖에 없을 경우 순수 텍스트만 남김
			for (let i = 0; i < realLines.length; i++) {
				realLines[i] = realLines[i].replaceAll("[", "").replaceAll("]", "").replaceAll("​", "").trim();
			}
			text = realLines.join("\\N");
		}
	}
	return text;
}
window.textToHtml = function(text) {
	Subtitle._tmp.innerText = text;
	return Subtitle._tmp.innerHTML;
}
window.SyncType = Subtitle.SyncType;

Subtitle.video = {
		path: null
	,	FR: 23976 // 기본값 23.976fps
	,	FL: 1000000 / 23976
	,	fs: []
	,	kfs: []
	,	width: 1920
	,	height: 1080
	,	ffmpeg: null
	,	ffprobe: null
}
Subtitle.findSync = (sync, fs=null, findNear=true, from=0, to=-1) => {
	if (fs == null) fs = Subtitle.video.fs;
	if (fs.length == 0) return null;
	if (fs.length == 1) {
		return (findNear || (fs[0] == sync)) ? fs[0] : null;
	}
	if (to < 0) {
		// 최초 파라미터 없이 탐색 시작일 때
		to = fs.length;
		if (sync > fs[to - 1]) {
			// 마지막 프레임보다 뒤쪽 싱크일 때
			return findNear ? fs[to - 1] : null;
		}
	}
	if (from + 1 == to) {
		const dist0 = sync - fs[from];
		const dist1 = fs[to] - sync;
		if (dist0 <= dist1) {
			return (findNear || (dist0 == 0)) ? fs[from] : null;
		} else {
			return (findNear || (dist1 == 0)) ? fs[to] : null;
		}
	}
	const mid = from + Math.floor((to - from) / 2);
	if (fs[mid] < sync) {
		return Subtitle.findSync(sync, fs, findNear, mid, to);
	} else {
		return Subtitle.findSync(sync, fs, findNear, from, mid);
	}
}
Subtitle.findSyncIndex = (sync, fs=null, from=0, to=-1) => {
	if (fs == null) fs = Subtitle.video.fs;
	if (fs.length == 0) return null;
	if (to < 0) to = fs.length;
	if (from + 1 == to) {
		const dist0 = sync - fs[from];
		const dist1 = fs[to] - sync;
		if (dist0 <= dist1) {
			return from;
		} else {
			return to;
		}
	}
	const mid = from + Math.floor((to - from) / 2);
	if (fs[mid] < sync) {
		return Subtitle.findSyncIndex(sync, fs, mid, to);
	} else {
		return Subtitle.findSyncIndex(sync, fs, from, mid);
	}
}
window.rand = Subtitle.rand = function(index=0, min=100, max=null) {
	if (max == null) {
		// 인자가 2개면 rand(index, max) -> rand(index, 0, max)로 동작
		max = min;
		min = 0;
	}
	let t = index + 0x6D2B79F5;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7 ), t | 6);
	const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	return min + Math.floor(v * (max + 1 - min));
}

window.SyncAttr = Subtitle.SyncAttr = function(start, end, startType, endType, text, origin=null) {
	this.start = start ? start : 0;
	this.end   = end   ? end   : 35999999;
	this.startType = startType ? startType : SyncType.normal;
	this.endType   = endType   ? endType   : SyncType.normal;
	this.text = text ? text : null; // 이것도 옛날에 왜 text라고 했지... attrs 같은 걸로 할걸...
	this.origin = origin;
}
SyncAttr.prototype.getLineCount = function () {
	if (!this.text) return 0;
	
	let count = 1;
	this.text.forEach((attr) => {
		if (attr.attrs && attr.furigana) {
			count += 0.5;
		} else {
			count += attr.text.split("\n").length - 1;
		}
	});
	return count;
}
Subtitle.metrics = {};
Subtitle.getMetrics = function(fn) {
	let metrics = this.metrics[fn];
	if (!metrics) {
		const ctx = this.ctx ?? (this.canvas ?? (this.canvas = document.createElement("canvas"))).getContext("2d");
		ctx.font = `bold 144px ${fn}`;
		ctx.textBaseline = "bottom";
		// 알파벳 대문자, 소문자, 밑으로 처지는 글자(g, j, p)가 모두 포함된 더미 텍스트
		this.metrics[fn] = metrics = ctx.measureText("Mjg|qyÉgf");
	}
	return metrics;
}
Subtitle.getFontRatio = function(fn) {
	const metric = this.getMetrics(fn);
	if (metric.ratio) {
		return metric.ratio;
	}
	if (fn == "Meiryo") {
		// 예외처리... 계산 결과가 많이 튐...
		return metric.ratio = 0.92;
	}
	// TODO: fontBoundingBoxAscent 기반이 아닌 다른 방식이 있을 것 같음
	return metric.ratio = this.getMetrics("맑은 고딕").fontBoundingBoxAscent / metric.fontBoundingBoxAscent;
}
Subtitle.Width =
{	DEFAULT_FONT: { fontFamily: "맑은 고딕", fontSize: "72px", fontWeight: "bold" }
,	getWidth: function(input, font) {
		if (typeof input == "string") {
			if (!font) font = this.DEFAULT_FONT;
			
			if (!this.div) {
				this.div = document.createElement("div");
				this.div.style.position = "absolute";
				this.div.style.bottom = "100%";
				this.div.style.height = "100px";
				this.div.style.whiteSpace = "pre";
				document.body.append(this.div);
			}
			for (let name in font) {
				this.div.style[name] = font[name];
			}
			this.div.innerText = input;
			return this.div.clientWidth * Subtitle.getFontRatio(font.fontFamily);
			
		} else {
			// [Attr] 배열
			let width = 0;
			input.forEach((item) => {
				width += item.getWidth();
			});
			return width;
		}
	}
,	getWidths: function(lines) {
		const widths = [];
		lines.forEach((line) => {
			widths.push(this.getWidth(line));
		});
		return widths;
	}
,	"　": {}
,	getOneWidth: function(font) {
		const key = `${font.fontFamily} ${font.fontWeight} ${font.fontSize}`;
		let w = this["　"][key];
		if (!w) {
			this["　"][key] = w = Subtitle.Width.getWidth("　", font);
		}
		return w;
	}
,	getAppend: function(targetWidth, isBoth, font) {
		if (!font) font = this.DEFAULT_FONT;
	
		if (isBoth) targetWidth /= 2;
		
		let whiteSpace = "";
		let lastWidth = 0;
		let thisWidth = 0;
		if (thisWidth >= targetWidth) {
			return whiteSpace;
		}
		
		// 기본적으로 전각 공백 width를 기준으로 필요한 개수 카운트, 하나 모자란 상태까지 확인
		const count = Math.floor((targetWidth - thisWidth) / this.getOneWidth(font));
		for (let i = 0; i < count - 1; i++) {
			whiteSpace += "　";
		}
		thisWidth = Subtitle.Width.getWidth(whiteSpace, font);
		
		// 문자가 아닌 실제 문자열 폭 계산에선 부정확할 수 있으므로 후처리 필요
		while (thisWidth < targetWidth) {
			lastWidth = thisWidth;
			whiteSpace += "　";
			thisWidth = Subtitle.Width.getWidth(whiteSpace, font);
		}
		thisWidth = lastWidth;
		whiteSpace = whiteSpace.substring(0, whiteSpace.length - 1);
		
		// 반각 공백 적절한 만큼 추가
		while (thisWidth < targetWidth) {
			lastWidth = thisWidth;
			whiteSpace += " ";
			thisWidth = Subtitle.Width.getWidth(whiteSpace, font);
		}
		if (thisWidth - targetWidth > targetWidth - lastWidth) {
			whiteSpace = whiteSpace.substring(0, whiteSpace.length - 1);
		}
		
		return isBoth ? whiteSpace : Subtitle.Width.appendToRight(whiteSpace);
	}
,	getAppendToTarget: function(width, targetWidth) {
		return this.getAppend(targetWidth - width, false, this.DEFAULT_FONT);
	}
,	appendToRight: function(append) {
		const index = append.indexOf(' ');
		if (index > 0) {
			return append.substring(index) + append.substring(0, index);
		}
		return append;
	}
}

// 객체 복사용이 아닌, 기존 속성에 이어지는 새 객체를 만드는 쪽으로 만들었던 부분이라 text는 비운 채로 생성함
// SMI 복원용 태그는 기본적으론 복사 안 함
window.Attr = Subtitle.Attr = function(old, text="") {
	if (old) {
		this.text = text;
		this.b    = old.b;
		this.i    = old.i;
		this.u    = old.u;
		this.s    = old.s;
		this.fs   = old.fs;
		this.fn   = old.fn;
		this.fc   = old.fc;
		this.ass  = old.ass;
		this.fade = old.fade;
		this.flow = old.flow;
		this.shake = old.shake;
		this.typing = old.typing;
		this.furigana = old.furigana;
	} else {
		this.text = text;
		this.b    = false; // Bold
		this.i    = false; // Italic
		this.u    = false; // Underline
		this.s    = false; // Strike
		this.fs   = 0;	// FontSize
		this.fn   = ""; // FontName
		this.fc   = ""; // Fontcolor
		this.ass  = null;
		this.fade = 0; // 형식> in: 1 / out: -1 / #ABCDEF / #ABCDEF~#FEDCBA / nn%
		this.flow = null;
		this.shake = null;
		this.typing = null;
	}
}
Attr.TypingAttr = function(mode, start, end) {
	this.cursor = (mode == Typing.Mode.keyboard) ? Typing.Cursor.visible : Typing.Cursor.invisible;
	this.mode   = mode;
	this.start  = start ? start : 0;
	this.end    = end   ? end   : 0;
}

Attr.prototype.clone = function(withText=true) {
	return new Attr(this, withText ? this.text : "");
}

// ASS 그대로 쓸 속성만 넣음
Attr.junkAss = function(ass) {
	const attr = new Attr();
	attr.ass = ass;
	return attr;
}
Attr.prototype.isEmpty = function () {
	return this.text.replaceAll(" ", "").replaceAll("　", "").replaceAll("\n", "").length == 0;
}

Attr.prototype.getWidth = function() {
	const css = JSON.parse(JSON.stringify(Subtitle.Width.DEFAULT_FONT));
	if (this.fs) css.fontSize   = this.fs;
	if (this.fn) css.fontFamily = this.fn;
	css.fontWeight = (this.b ? "bold" : null);
	return Subtitle.Width.getWidth(this.text, css);
}
Attr.getWidths = (attrs) => {
	const widths = [];
	let width = 0;
	let index = 0;
	attrs.forEach((attr) => {
		if (attr.text.indexOf('\n') >= 0) { // 중간에 줄바꿈이 있을 때
			const sAttr = new Attr(attr);
			const textLines = attr.text.split("\n");
			sAttr.text = textLines[0];
			width += sAttr.getWidth();
			
			for (let i = 1; i < textLines.length; i++) {
				widths.push(width);
				sAttr.text = textLines[i];
				width = sAttr.getWidth();
			}
			
		} else {
			width += attr.getWidth();
		}
	});
	widths.push(width);
	return widths;
}
Attr.getSumWidth = (attrs) => {
	let sum = 0;
	Attr.getWidths(attrs).forEach((w) => {
		sum += w;
	});
	return sum;
}

Attr.fromSubtitle = (subtitle) => {
	return subtitle.toAttrs();
}
Attr.linesFromSubtitle = (subtitle) => {
	const attrs = Attr.fromSubtitle(subtitle);
	
	let line = [];
	const lines = [line];
	let index = 0;
	attrs.forEach((attr) => {
		if (attr.text.indexOf('\n') >= 0) { // 중간에 줄바꿈이 있을 때
			const textLines = attr.text.split("\n");
			line.push(new Attr(attr, textLines[0]));
			
			for (let i = 1; i < textLines.length; i++) {
				lines.push(line = [new Attr(attr, textLines[i])]);
			}
			
		} else {
			line.push(attr);
		}
	});
	return lines;
}
Attr.toSubtitle = (attrs, subtitle) => {
	subtitle.fromAttrs(attrs);
}

Attr.prototype.toHtml = function() {
	if (this.text == null || this.text.length == 0) {
		return "";
	}
	
	let css = [];
	if (this.b) css.push("font-weight: bold;");
	if (this.i) css.push("font-style: italic;");
	if (this.u) {
		if (this.s) {
			css.push("text-decoration: line-through underline;");
		} else {
			css.push("text-decoration: underline;");
		}
	} else if (this.s) {
		css.push("text-decoration: line-through;");
	}
	if (this.fs > 0) css.push(`font-size: ${fs}px; line-height: ${ 11 + 4 * this.fs }px;`);
	if (this.fn != null && this.fn.length > 0) css.push(`font-family: '${this.fn}';`);
	if (this.fc != null && this.fc.length > 0) css.push(`color: #${this.fc};`);
	return `<span${ (css.length > 0 ? ` style="${css.join(' ')}"` : "") }>`
		+ Subtitle.textToHtml(text).replaceAll(" ", "&nbsp;").replaceAll("\n", "​<br>​")
		+ "</span>";
}
Attr.toHtml = (attrs) => {
	let result = "";
	attrs.forEach((attr) => {
		result += attr.toHtml();
	});
	return result;
}

Attr.toText = (attrs) => {
	let result = "";
	attrs.forEach((attr) => {
		result += attr.text;
	});
	return result;
}

window.Color = Subtitle.Color = function(target, color, index=0) {
	this.index = index; // 페이드 index가 아니라, 속성의 index를 변칙적으로 사용 중...
	this.target = target;
	
	if (color.length == 7 && color[0] == "#") {
		color = color.substring(1);
	}
	// 16진수 맞는지 확인
	if (isFinite("0x" + color)) {
		this.r = this.tr = Color.v(color.substring(0, 2));
		this.g = this.tg = Color.v(color.substring(2, 4));
		this.b = this.tb = Color.v(color.substring(4, 6));
	} else {
		this.r = this.tr = 255;
		this.g = this.tg = 255;
		this.b = this.tb = 255;
	}
	
	if (target == 1) {
		this.target = 255;
		this.r = this.g = this.b = 0;
	} else if (target == -1) {
		this.target = 0;
		this.tr = this.tg = this.tb = 0;
	} else if (typeof target == "string") {
		if (target.endsWith("%")) {
			let ratio = target.substring(0, target.length - 1);
			if (isFinite(ratio)) {
				ratio = Math.max(0, Math.min(Number(ratio), 100)) / 100;
				this.target = Math.round(ratio * 255);
				this.tr = this.r * ratio;
				this.tg = this.g * ratio;
				this.tb = this.b * ratio;
			}
		} else {
			if (target.length == 7 && target[0] == "#") {
				target = target.substring(1);
			}
			// 16진수 맞는지 확인
			if (isFinite("0x" + target)) {
				this.tr = Color.v(target.substring(0, 2));
				this.tg = Color.v(target.substring(2, 4));
				this.tb = Color.v(target.substring(4, 6));
			}
		}
	}
}
Color.v = (c) => {
	if (c.length == 1) {
		if (c >= '0' && c <= '9')
			return c.charCodeAt() - 48
		if (c >= 'a' && c <= 'z')
			return c.charCodeAt() - 87;
		if (c >= 'A' && c <= 'Z')
			return c.charCodeAt() - 55;
		return 0;
		
	} else {
		let v = 0;
		for (let i = 0; i < c.length; i++) {
			v = v * 16 + Color.v(c[i]);
		}
		return v;
	}
}
Color.c = (v) => {
	return v < 10 ? String.fromCharCode(v + 48) : String.fromCharCode(v + 55);
}
Color.hex = (v) => {
	return "" + Color.c(v / 16) + Color.c(v % 16);
}
Color.prototype.getColor = function(value, total) {
	return [
		(Math.ceil(((this.r * (total - value)) + (this.tr * value)) / total))
	,	(Math.ceil(((this.g * (total - value)) + (this.tg * value)) / total))
	,	(Math.ceil(((this.b * (total - value)) + (this.tb * value)) / total))
	];
}
Color.prototype.get = function(value, total) {
	const color = this.getColor(value, total);
	return Color.hex(color[0]) + Color.hex(color[1]) + Color.hex(color[2]);
}
Color.prototype.smi = function(value, total) {
	return `#${this.get(value, total)}`;
}
Color.prototype.ass = function(value, total) {
	if (isFinite(this.target)) {
		// 색상 페이드가 아닌 경우 투명도로 처리함
		let opacity = 0;
		if (this.target == 255) { // 페이드인
			opacity = Math.round(255 * value / total);
		} else {
			opacity = Math.round(this.target + ((255 - this.target) * (total - value) / total));
		}
		return `&H${ Color.hex(opacity) }&`;
	}
	const color = this.getColor(value, total);
	return `&H${ Color.hex(color[2]) }${ Color.hex(color[1]) }${ Color.hex(color[0]) }&`;
}

Subtitle.optimizeSync = (time=0, fromFrameSync=false) => {
	if (time >= 35999999) {
		return 35999999;
	}
	if (time < 0) time = 0;
	if (Subtitle.video.fs.length) {
		const index = Subtitle.findSyncIndex(time);
		if (index > 0) {
			// 팟플레이어에서 ASS/SRT 자막의 경우
			// 전후 프레임의 ⅔ 타이밍에 찍은 싱크부터 다음 프레임에 표시하는 것으로 보임
			// fkf 파일 정수값이 반올림된 상태여서, 커트라인 잘못 넘어가지 않도록 1을 빼줌
			time = (Subtitle.video.fs[index - 1] + Subtitle.video.fs[index] * 2) / 3 - 1;
		} else {
			time = Subtitle.video.fs[0];
		}
	} else {
		if (fromFrameSync) {
			// 프레임 싱크 정보 없이 보정 필요한 경우, 일률적으로 15ms로 보정
			time -= 15;
		}
	}
	return time;
}


/******* ASS *******/

window.AssEvent = Subtitle.AssEvent = function(start, end, style, text, layer=0) {
	this.key = "Dialogue";
	this.Layer = layer;
	this.Start = AssEvent.toAssTime(this.start = start, true); // 소문자 start/end: ms 단위 숫자값
	this.End   = AssEvent.toAssTime(this.end   = end  , true); // 대문자 Start/End: ASS 형식 시간값
	this.Style = style;
	this.Name = "";
	this.MarginL = 0;
	this.MarginR = 0;
	this.MarginV = 0;
	this.Effect = "";
	this.Text = text;
}
AssEvent.useAlignDialogue = true;
AssEvent.rubyPos = 0;
AssEvent.toAssTime = (time=0, fromFrameSync=false) => {
	return AssEvent.timeToAssTime(Subtitle.optimizeSync(time, fromFrameSync));
}
AssEvent.timeToAssTime = (time) => {
	const h = Math.floor( time / 3600000);
	const m = Math.floor( time /   60000) % 60;
	const s = Math.floor( time /    1000) % 60;
	const ds= Math.floor((time % 1000) / 10);
	return `${h}:${intPadding(m)}:${intPadding(s)}.${intPadding(ds)}`;
}
AssEvent.fromAssTime = (assTime, toFrameSync=false) => {
	const vs = assTime.split(':');
	let time = ((Number(vs[0]) * 360000) + (Number(vs[1]) * 6000) + (Number(vs[2].replaceAll(".", "")))) * 10;
	if (vs[0] == 9) {
		// 9시간 넘는 영상은 존재하지 않음. 종료싱크 없는 경우에 넣어준 임의의 값
		time = 35999999;
	} else if (toFrameSync) {
		time = AssEvent.optimizeSync(time);
	}
	return time;
}
window.intPadding = function(value, length=2) {
	value = `${value}`;
	while (value.length < length) {
		value = `0${value}`;
	}
	return value;
}

AssEvent.sColorFromAttr = (soColor) => {
	return soColor.length == 6 ? `&H${ soColor.substring(4, 6) }${ soColor.substring(2, 4) }${ soColor.substring(0, 2) }&` : soColor;
}
AssEvent.colorToAttr = (soColor) => {
	return `${ soColor.substring(6, 8) }${ soColor.substring(4, 6) }${ soColor.substring(2, 4) }`;
}
AssEvent.colorFromAttr = (attrColor) => {
	return AssEvent.sColorFromAttr(attrColor);
}

//팟플레이어에서 실제 의도한 프레임에 출력되도록 시간값 재계산
AssEvent.optimizeSync = function(sync) {
	const fs = Subtitle.video.fs;
	let aegisubSyncs = Subtitle.video.aegisubSyncs;
	if (!aegisubSyncs) {
		// Aegisub에서 싱크 찍을 때 찍히는 싱크 -> 버림을 하면서 빨리 나오는 경우가 발생함
		aegisubSyncs = [0];
		for (let i = 1; i < fs.length; i++) {
			let bfr = fs[i - 1];
			let now = fs[i];
			aegisubSyncs.push(Math.floor((bfr + now) / 20) * 10);
		}
		Subtitle.video.aegisubSyncs = aegisubSyncs;
	}
	let i = 0;
	for (; i < aegisubSyncs.length; i++) {
		if (sync < aegisubSyncs[i]) {
			// 싱크 위치 찾음
			return (i == 1 && fs[0] == 0) ? 1 : fs[i - 1]; // ASS 0:00:00.00은 출력되지만, SMI 0ms는 출력되지 않아 1ms 부여
		}
	}
	// 위에서 못 찾았으면 마지막 싱크로 맞춰줌
	return Subtitle.video.fs[i - 1];
}
AssEvent.prototype.optimizeSync = function() {
	this.Start = AssEvent.toAssTime((this.start = AssEvent.optimizeSync(this.start)), true);
	if (this.end == 35999999) {
		// 종료싱크 없이 생성한 값
		return;
	}
	this.End   = AssEvent.toAssTime((this.end   = AssEvent.optimizeSync(this.end  )), true);
}

AssEvent.prototype.fromSync = function(sync) {
	this.Start = AssEvent.toAssTime(this.start = sync.start);
	this.End   = AssEvent.toAssTime(this.end   = sync.end  );
	this.Style = sync.style ? sync.style : "Default";
	this.Text = (this.texts = AssEvent.fromAttrs(sync.text))[0];
	return this;
}
AssEvent.fromAttrs = (attrs) => {
	const assAttrs = [];
	attrs.forEach((attr) => {
		if (!attr.comment && attr.ass !== "") { // ASS 변환 제외 대상은 미리 없애고 시작
			assAttrs.push(attr);
		}
	});
	const texts = AssEvent.inFromAttrs(assAttrs);
	for (let i = 0; i < texts.length; i++) {
		texts[i] = texts[i].trim();
	}
	return texts;
}
AssEvent.inFromAttrs = (attrs, checkFurigana=true, checkFade=true, checkAss=true, last=null) => {
	if (checkFurigana) {
		// 후리가나 체크 - 스타일 자체에서 fscx, fscy 지정된 경우에는 정상 동작 보장 못 함 
		let hasFurigana = false;
		for (let i = 0; i < attrs.length; i++) {
			if (attrs[i].furigana) {
				hasFurigana = true;
				break;
			}
		}
		if (hasFurigana) {
			let line = { attrs: [] };
			let isPrev = true;
			const prevAttrs = [];
			const lines = [line];
			attrs.forEach((attr) => {
				if (isPrev) {
					if (attr.text || attr.attrs) {
						isPrev = false;
					} else {
						prevAttrs.push(attr);
						return;
					}
				}
				if (attr.attrs || attr.text.indexOf("\n") < 0) {
					line.attrs.push(attr);
					
				} else {
					const text = attr.text.split("\n");
					let newAttr = attr.clone();
					newAttr.text = text[0];
					line.attrs.push(newAttr);
					
					for (let j = 1; j < text.length; j++) {
						newAttr = attr.clone();
						newAttr.text = text[j];
						lines.push(line = { attrs: [newAttr] });
					}
				}
			});
			
			let count = 0;
			let fscx = "";
			let fscy = "";
			lines.forEach((line) => {
				line.furigana = [];
				line.attrs.forEach((attr, j) => {
					if (attr.furigana) {
						const furigana = [];
						if (j > 0) {
							furigana.push(Attr.junkAss(`{\\furigana\\fscy${ fscy ? fscy/2 : 50 }\\alpha&HFF&}`));
							// 기존의 태그는 삭제
							const sliceds = line.attrs.slice(0, j);
							sliceds.forEach((sliced, s) => {
								if (sliced.ass) {
									const parts = sliced.ass.split('{');
									parts.forEach((part, p) => {
										if (p % 1) return;
										const inPart = part.split('}');
										const tags = inPart[0].split('\\');
										for (let t = 0; t < tags.length; t++) {
											const tag = tags[t];
											if (tag.startsWith("fscy")) {
												tags.splice(t--, 1);
											}
										}
										inPart[0] = tags.join("\\");
										parts[p] = inPart.join("}");
									});
									sliceds[s] = Attr.junkAss(parts.join("{"));
								}
							});
							furigana.push(...sliceds);
							furigana.push(Attr.junkAss(`{\\alpha\\fscx${ fscx ? fscx/2 : 50 }}`));
						} else {
							furigana.push(Attr.junkAss(`{\\furigana\\fscy${ fscy ? fscy/2 : 50 }\\fscx${ fscx ? fscx/2 : 50 }}`));
						}
						
						if (attr.attrs) {
							furigana.push(...attr.furigana);
						} else {
							furigana.push(attr.furigana);
						}
						
						if (j < line.attrs.length - 1) {
							furigana.push(Attr.junkAss(`{\\fscx${ fscx ? fscx : "" }\\alpha&HFF&}`));
							furigana.push(...line.attrs.slice(j + 1));
							furigana.push(Attr.junkAss(`{\\alpha\\fscx\\fscy}\\N`));
						} else {
							furigana.push(Attr.junkAss(`{\\fscx\\fscy}\\N`));
						}
						line.furigana.push(furigana);
					} else {
						// 후리가나 사용 전 fscx/fscy 값 확인
						(attr.ass ? attr.ass : attr.text).split('{').forEach((part, p) => {
							if (p % 1) return;
							part.split('}')[0].split('\\').forEach((tag) => {
								if (tag.startsWith("fscx")) {
									let v = tag.substring(4);
									fscx = isFinite(v) ? Number(v) : "";
								} else if (tag.startsWith("fscy")) {
									let v = tag.substring(4);
									fscy = isFinite(v) ? Number(v) : "";
								}
							});
						});
					}
				});
				count = Math.max(count, line.furigana.length);
			});
			
			function push(combined, attrs) {
				attrs.forEach((attr) => {
					if (attr.attrs) {
						combined.push(...attr.attrs);
					} else {
						combined.push(attr);
					}
				});
			}
			
			const texts = [];
			if (AssEvent.rubyPos) {
				// 위치 조정 있으면 기본값은 별도로 생성
				const combined = [];
				combined.push(...prevAttrs);
				lines.forEach((line, i) => {
					if (i > 0) {
						combined.push(Attr.junkAss("\\N"));
					}
					if (line.furigana.length) {
						combined.push(Attr.junkAss("{\\fscy50\\fscx50}　{\\furifree\\fscx\\fscy}\\N"));
					}
					push(combined, line.attrs);
				});
				texts.push(AssEvent.inFromAttrs(combined, false)[0]);
			}
			for (let c = 0; c < count; c++) {
				const combined = [];
				combined.push(...prevAttrs);
				lines.forEach((line, i) => {
					if (i > 0) {
						combined.push(Attr.junkAss("\\N"));
					}
					if (line.furigana.length) {
						if (c < line.furigana.length) {
							push(combined, line.furigana[c]);
						} else {
							combined.push(Attr.junkAss("{\\fscy50\\fscx50}　{\\furifree\\fscx\\fscy}\\N"));
						}
					}
					if (c || AssEvent.rubyPos) {
						combined.push(Attr.junkAss("{\\alpha&HFF&}"));
						push(combined, line.attrs);
						combined.push(Attr.junkAss("{\\alpha}"));
					} else {
						push(combined, line.attrs);
					}
				});
				texts.push(AssEvent.inFromAttrs(combined, false)[0]);
			}
			return texts;
		}
	}
	
	// 페이드 효과 있을 경우
	// 일부 페이드 인/아웃 - 겹치는 객체 만들어서 처리해야 함
	// 색상to색상인 경우 - \t 태그로 구현
	if (checkFade) {
		let count = 0;
		let countHides = 0;
		const baseAttrs = [];
		attrs.forEach((orig) => {
			const attr = new Attr(orig, orig.text);
			if (attr.fade != 0) {
				count++;
				if (isNaN(attr.fade)) {
					countHides++; // 색상 페이드 있으면 무조건 카운트
				}
			}
			attr.fade = 0;
			baseAttrs.push(attr);
		});
		
		if (count) {
			const texts = [];
			
			{	// 페이드 인
				count = 0;
				let countHide = 0;
				const fadeAttrs = [Attr.junkAss("{\\fad([FADE_LENGTH],0)}")];
				let wasFade = false;
				let isFirst = true;
				attrs.forEach((orig, i) => {
					const attr = new Attr(orig, orig.text);
					const base = baseAttrs[i];
					if (attr.fade == 1) {
						count++;
						isFirst = false;
						if (!wasFade) {
							// 페이드 대상 원본 투명화
							base.hide = true;
							// 페이드 대상 활성화
							if (countHide > 0) {
								fadeAttrs.push(Attr.junkAss("{\\alpha}"));
							}
							wasFade = true;
						}
						
					} else if (!attr.isEmpty()) {
						if (wasFade || isFirst) {
							// 페이드 비대상 비활성화
							isFirst = false;
							fadeAttrs.push(Attr.junkAss("{\\alpha&HFF&}"));
							wasFade = false;
							countHide++;
						}
					}
					attr.fade = 0;
					fadeAttrs.push(attr);
				});
				if (count) {
					texts.push(...AssEvent.inFromAttrs(fadeAttrs, false, false));
					countHides += countHide;
				}
			}
			
			{	// 페이드 아웃
				count = 0;
				let countHide = 0;
				const fadeAttrs = [Attr.junkAss("{\\fad(0,[FADE_LENGTH])}")];
				let wasFade = false;
				let isFirst = true;
				attrs.forEach((orig, i) => {
					const attr = new Attr(orig, orig.text);
					const base = baseAttrs[i];
					if (attr.fade == -1) {
						count++;
						isFirst = false;
						if (!wasFade) {
							// 페이드 대상 원본 투명화
							base.hide = true;
							// 페이드 대상 활성화
							if (countHide > 0) {
								fadeAttrs.push(Attr.junkAss("{\\alpha}"));
							}
							wasFade = true;
						}
						
					} else if (!attr.isEmpty()) {
						if (wasFade || isFirst) {
							// 페이드 비대상 비활성화
							isFirst = false;
							fadeAttrs.push(Attr.junkAss("{\\alpha&HFF&}"));
							wasFade = false;
							countHide++;
						}
					}
					attr.fade = 0;
					fadeAttrs.push(attr);
				});
				if (count) {
					texts.push(...AssEvent.inFromAttrs(fadeAttrs, false, false));
					countHides += countHide;
				}
			}
			
			{	// % 페이드
				count = 0;
				let countHide = 0;
				const fadeAttrs = [];
				let wasFade = false;
				let isFirst = true;
				attrs.forEach((orig, i) => {
					const attr = new Attr(orig, orig.text);
					const base = baseAttrs[i];
					let ratio = 100;
					if (typeof attr.fade == "string" && attr.fade.endsWith("%")) {
						let value = attr.fade.substring(0, attr.fade.length - 1);
						if (isFinite(value)) {
							ratio = Math.max(0, Math.min(Number(value), 100));
						}
					}
					if (ratio < 100) {
						count++;
						if (!wasFade) {
							// 페이드 대상 원본 투명화
							base.hide = true;
							// 페이드 대상 활성화
							const alpha = Math.round(255 * (100 - ratio) / 100);
							const junk = new Attr(attr);
							junk.ass = `{${ isFirst ? '' : '\\alpha' }\\fade(0,0,${alpha},0,0,0,[FADE_LENGTH])}`;
							fadeAttrs.push(junk);
							wasFade = true;
						}
						
					} else if (!attr.isEmpty()) {
						if (wasFade || isFirst) {
							// 페이드 비대상 비활성화
							isFirst = false;
							const junk = new Attr(attr);
							junk.ass = "{\\alpha&HFF&}";
							fadeAttrs.push(junk);
							wasFade = false;
							countHide++;
						}
					}
					attr.fade = 0;
					fadeAttrs.push(attr);
				});
				if (count) {
					texts.push(...AssEvent.inFromAttrs(fadeAttrs, false, false));
					countHides += countHide;
				}
			}
			
			if (countHides) {
				// 페이드인/아웃와 무관하게 보이는 내용물
				let wasHide = false;
				let isFadeOnly = true;
				
				// 색상 페이드도 함께 구현
				const fadeAttrs = [];
				let wasFade = false;
				
				baseAttrs.forEach((base, i) => {
					let tag = "";
					if (!wasHide && base.hide) {
						tag = "{\\alpha&HFF&}";
						wasHide = true;
					} else if (wasHide && !base.hide) {
						tag = "{\\alpha}";
						wasHide = false;
					}
					if (isFadeOnly && !base.hide && base.text) {
						isFadeOnly = false;
					}
					if (wasHide) {
						base.text = tag + base.text;
						fadeAttrs.push(base);
					} else {
						const attr = new Attr(base, base.text);
						const fade = attrs[i].fade; // base는 fade값을 이미 지운 상태임
						let isFade = false;
						if (typeof fade == "string" && fade[0] == "#" && fade.length == 7) {
							// 페이드 생성
							const fadeAttr = attr.clone();
							fadeAttr.text = tag + `{\\t(\\c&H${fade.substring(5,7)}${fade.substring(3,5)}${fade.substring(1,3)}&)}` + fadeAttr.text;
							fadeAttrs.push(fadeAttr);
								
							// 페이드 뒤쪽 색상 강제 초기화
							if (i < attrs.length - 1) {
								const fcAttr = attrs[i + 1].clone(false);
								fcAttr.ass = (fcAttr.fc ? `{\\c&H${fcAttr.fc.substring(4,6)}${fcAttr.fc.substring(2,4)}${fcAttr.fc.substring(0,2)}&}` : "{\\c}");
								fadeAttrs.push(fcAttr);
							}
							wasFade = true;
							
						} else {
							if (wasFade) {
								// 페이드 해제
								const fcAttr = attr.clone(false);
								fcAttr.ass = (attr.fc ? `{\\c&H${attr.fc.substring(4,6)}${attr.fc.substring(2,4)}${attr.fc.substring(0,2)}&}` : "{\\c}");
								fadeAttrs.push(fcAttr);
								wasFade = false;
							}
							attr.text = tag + attr.text;
							fadeAttrs.push(attr);
						}
					}
				});
				if (!isFadeOnly) {
					texts.push(...AssEvent.inFromAttrs(fadeAttrs, false, false));
				}
			}
			return texts;
		}
	}
	
	let text = "";
	
	// ASS 변환용 속성 먼저 처리
	let assEnd = 0;
	if (checkAss) {
		let last = null;
		let lastBeforeString = null;
		for (let i = 0; i < attrs.length; i++) {
			const attr = attrs[i];
			
			if (typeof attr.ass == "string") {
				// ASS 속성 이전 부분 처리
				text += AssEvent.inFromAttrs(attrs.slice(assEnd, i), false, false, false, lastBeforeString);
				// TODO: 최종 상태는 .ass 값 기반으로 재계산하는 게 맞을 듯?
				lastBeforeString = last;
				
				// ASS 속성 처리
				for (; i < attrs.length; i++) {
					if (attr.ass != attrs[i].ass) {
						assEnd = i;
						i--; // 다음 루프에 ++ 됨
						break;
					}
				}
				if (i == attrs.length) {
					// ASS 속성 이후 내용물 없음
					// 속성 채워주는 것도 무의미
					assEnd = i;
				} else {
					// 의도적으로 구분함, 최종 단계에서 제거
					text += `{\\ass1}${attr.ass}{\\ass0}`;
				}
			} else {
				last = attr;
			}
		}
	}
	
	// ASS 변환용 속성 없는 부분
	if (last == null) {
		if (assEnd > 0) {
			last = attrs[assEnd - 1];
		} else {
			last = new Attr();
		}
	}
	for (let i = assEnd; i < attrs.length; i++) {
		const attr = attrs[i];
		
		if (attr.fade ==  1) text += "{\\fad([FADE_LENGTH],0)}";
		if (attr.fade == -1) text += "{\\fad(0,[FADE_LENGTH])}";
		
		if      (!last.b &&  attr.b) text += "{\\b1}";
		else if ( last.b && !attr.b) text += "{\\b0}";
		
		if      (!last.i &&  attr.i) text += "{\\i1}";
		else if ( last.i && !attr.i) text += "{\\i0}";
		
		if      (!last.u &&  attr.u) text += "{\\u1}";
		else if ( last.u && !attr.u) text += "{\\u0}";
		
		if      (!last.s &&  attr.s) text += "{\\s1}";
		else if ( last.s && !attr.s) text += "{\\s0}";
		
		if (last.fn != attr.fn) text += `{\\fn${ attr.fn ? attr.fn : "" }}`;
		
		if (last.fs != attr.fs) text += `{\\fs${ attr.fs ? (Math.round(attr.fs / 5.86 * (25.5 * 1.001) * 100) / 100) : "" }}`;
		
		if (attr.fc.length == 15 && attr.fc[0] == '#' && attr.fc[7] == '~' && attr.fc[8] == '#') {
			// 그라데이션 분할
			const cFrom = attr.fc.substring(0,  7);
			const cTo   = attr.fc.substring(8, 15);
			const color = new Color(cTo, cFrom);
			
			let attrText = "";
			for (let k = 0; k < attr.text.length; k++) {
				const c = attr.text[k];
				switch (c) {
					case ' ':
					case '　': {
						// 공백문자엔 색상태그 붙일 필요 없음
						attrText += c;
						break;
					}
					default: {
						attrText += `{\\c${ color.ass(k, attr.text.length - 1) }}` + c;
					}
				}
			}
			attr.text = attrText;
			
		} else {
			if (last.fc != attr.fc) {
				text += `{\\c${ AssEvent.colorFromAttr(attr.fc) }}`;
			}
		}
		
		text += attr.text;
		
		last = attr;
	}
	
	return [text.replaceAll("\n", "\\N")];
}

// 뒤쪽에 붙은 군더더기 종료태그 삭제
AssEvent.prototype.clearEnds = function() {
	let text = this.Text;
	while (text.endsWith("}")) {
		if (text.endsWith("{}")) {
			// 의도적으로 넣은 것
			break;
		}
		let end = text.lastIndexOf("{");
		if (end > 0) {
			text = text.substring(0, end);
		} else {
			// {로 시작 - 의도적으로 넣은 것
			break;
		}
	}
	// 공백문자로 끝날 경우 잡아줘야 함
	if (text.endsWith(" ") || text.endsWith("　")) {
		text += "{}";
	}
	return this.Text = text;
}

AssEvent.fromSync = function(sync, style=null) {
	if (sync.origin && sync.origin.skip && !sync.origin.preAss) {
		// ASS 변환 제외 대상
		return [];
	}
	
	const events = sync.events = [];
	const start = sync.start;
	const end   = sync.end;
	
	let attrs = sync.text;
	
	const texts = AssEvent.fromAttrs(attrs);
	let fscxs = [];
	
	for (let i = 0; i < texts.length; i++) {
		let text = texts[i];
		if (text.indexOf("[FADE_LENGTH]") > 0) {
			text = text.replaceAll("[FADE_LENGTH]", end - start);
		}
		
		// ASS에선 필요 없는 공백문자 군더더기 제거
		if (style && style.pos) {
			let x = style.pos[0];
			let y = style.pos[1];
			
			let moved = false;
			
			// 다른 홀드랑 겹쳐서 기본적으로 올려야 하는 내용물
			if (style.Alignment == 2 && sync.bottom > style.MarginV) {
				y = style.pos[3] - sync.bottom;
				moved = true;
			}
			
			// 아래쪽에 공백줄 쌓아서 위로 올린 경우
			while (true) {
				let endsLength = 0;
				if (text.endsWith("\\N")) {
					endsLength = 2;
				} else if (text.endsWith("\\N　")) {
					endsLength = 3;
				} else if (text.endsWith("\\N{\\b1}　{\\b0}")) {
					endsLength = 13;
				} else if (text.endsWith("\\N{\\i1}　{\\i0}")) {
					endsLength = 13;
				}
				if (endsLength == 0) break;
				
				if (style.Name == "Default") {
					// 메인 홀드만 자동으로 pos 태그 반영
					y -= style.Fontsize * 1.1; // 팟플레이어 SMI 높이에 맞춤
					moved = true;
				}
				text = text.substring(0, text.length - endsLength);
			}
			// 위쪽에 공백줄 쌓아서 결합 맞춘 경우
			{
				let prev = "";
				// 앞쪽에 ASS 변환 전용 태그가 붙은 경우 건너뛰어야 함
				while (text.startsWith("{\\ass1}")) {
					const endIndex = text.indexOf("{\\ass0}");
					if (endIndex > 0) {
						prev += text.substring(0, endIndex + 7);
						text = text.substring(endIndex + 7);
					} else {
						// 원래 없으면 안 됨
						prev += text.substring(0, 7);
						text = text.substring(7);
					}
				}
				while (text.startsWith("{\\b1}　{\\b0}\\N") || text.startsWith("{\\i1}　{\\i0}\\N")) {
					text = text.substring(13);
				}
				if (prev) {
					text = prev + text;
				}
			}
			
			// 정렬용 좌우 여백 제거
			do {
				const align = (style && style.Alignment) ? style.Alignment : 2;
				
				if (align % 3 == 1) {
					// 왼쪽 정렬 -> 오른쪽 공백문자 제거
					const lines = text.split("\\N");
					for (let j = 0; j < lines.length; j++) {
						const parts = lines[j].split("{");
						for (let k = parts.length - 1; k >= 0; k--) {
							if (k == 0) {
								const part = parts[k];
								if (part.replaceAll("　", "").replaceAll("​", "").trim().length == 0) {
									// 실질 내용물 없으면 제거
									parts[k] = "";
								} else {
									// 현재 줄 오른쪽 공백문자 끝난 위치 찾아서 자르기
									let limit = part.length;
									for (; limit > 0; limit--) {
										const c = part[limit - 1];
										if (c != " " && c != "　" && c!= "​") {
											break;
										}
									}
									parts[k] = part.substring(0, limit);
									break;
								}
							} else {
								let part = parts[k].split("}");
								if (part.length < 2) {
									// } 없으면 태그 중간에 { 또 있었다는 뜻
									continue;
								}
								if (part.length > 2) {
									// } 중복으로 있으면 문자열 취급
									part = [part[0], part.slice(1).join("}")];
								}
								if (part[1].replaceAll("　", "").replaceAll("​", "").trim().length == 0) {
									// 실질 내용물 없으면 제거
									parts[k] = part[0] + "}";
								} else {
									// 현재 줄 오른쪽 공백문자 끝난 위치 찾아서 자르기
									let limit = part[1].length;
									for (; limit > 0; limit--) {
										const c = part[1][limit - 1];
										if (c != " " && c != "　" && c!= "​") {
											break;
										}
									}
									parts[k] = part[0] + "}" + part[1].substring(0, limit);
									break;
								}
							}
						}
						lines[j] = parts.join("{");
					}
					text = lines.join("\\N");
					break;
					
				} else if (align % 3 == 0) {
					// 오른쪽 정렬 -> 왼쪽 공백문자 제거
					const lines = text.split("\\N");
					for (let j = 0; j < lines.length; j++) {
						const parts = lines[j].split("{");
						for (let k = 0; k < parts.length; k++) {
							if (k == 0) {
								const part = parts[k];
								if (part.replaceAll("　", "").replaceAll("​", "").trim().length == 0) {
									// 실질 내용물 없으면 제거
									parts[k] = "";
								} else {
									// 현재 줄 왼쪽 공백문자 끝난 위치 찾아서 자르기
									let limit = 0;
									for (; limit < part.length; limit++) {
										const c = part[limit];
										if (c != " " && c != "　" && c!= "​") {
											break;
										}
									}
									parts[k] = part.substring(limit);
									break;
								}
							} else {
								const part = parts[k].split("}");
								if (part.length < 2) {
									// } 없으면 태그 중간에 { 또 있었다는 뜻
									continue;
								}
								if (part.length > 2) {
									// } 중복으로 있으면 문자열 취급
									part = [part[0], part.slice(1).join("}")];
								}
								if (part[1].replaceAll("　", "").replaceAll("​", "").trim().length == 0) {
									// 실질 내용물 없으면 제거
									parts[k] = part[0] + "}";
								} else {
									// 현재 줄 왼쪽 공백문자 끝난 위치 찾아서 자르기
									let limit = 0;
									for (; limit < part[1].length; limit++) {
										const c = part[1][limit];
										if (c != " " && c != "　" && c!= "​") {
											break;
										}
									}
									parts[k] = part[0] + "}" + part[1].substring(limit);
									break;
								}
							}
						}
						lines[j] = parts.join("{");
					}
					text = lines.join("\\N");
					break;
				}
				
				const lines = text.split("\\N");
				if (lines.length > 1 && text.indexOf("\\fs") > 0) {
					// 여러 줄인데 글씨 크기를 건드렸을 경우 작업하지 않음 (예: 흔들기 효과)
					break;
				}
				
				let minLeft = 99;
				let minRight = 99;
				
				for (let j = 0; j < lines.length; j++) {
					let line = lines[j];
					let prev = "";
					let next = "";
					while (line.startsWith("{")) {
						const tagEnd = line.indexOf("}") + 1;
						if (tagEnd) {
							if (line.startsWith("{}")) {
								// 의도적으로 넣은 것
								break;
							}
							const tag = line.substring(0, tagEnd);
							if (tag == "{\\ass1}") {
								// ASS 전용 태그 강제 지정한 부분
								const endIndex = line.indexOf("{\\ass0}");
								if (endIndex > 0) {
									prev += line.substring(7, endIndex);
									line = line.substring(endIndex + 7);
								} else {
									// 없으면 안 됨
									line = line.substring(tagEnd);
									break;
								}
							} else {
								if (tag.indexOf("\\u1") > 0 || tag.indexOf("\\s1") > 0) {
									// 밑줄이나 취소선이 있으면 공백으로 치부할 수 없음
									break;
								}
								prev += tag;
								line = line.substring(tagEnd);
							}
						} else {
							break;
						}
					}
					while (line.endsWith("}")) {
						const tagBegin = line.lastIndexOf("{");
						if (tagBegin > 0) {
							if (line.endsWith("{}")) {
								// 의도적으로 넣은 것
								break;
							}
							const tag = line.substring(tagBegin);
							if (tag == "{\\ass0}") {
								// ASS 전용 태그 강제 지정한 부분
								const beginIndex = line.lastIndexOf("{\\ass1}");
								if (beginIndex >= 0) {
									next = line.substring(beginIndex) + next;
									line = line.substring(0, beginIndex);
								} else {
									// 없으면 안 됨
									line = line.substring(0, tagBegin);
									break;
								}
							} else {
								if (tag.indexOf("\\u1") > 0 || tag.indexOf("\\s1") > 0) {
									// 밑줄이나 취소선이 있으면 공백으로 치부할 수 없음
									break;
								}
								next = tag + next;
								line = line.substring(0, tagBegin);
							}
						} else {
							break;
						}
					}
					
					line = line.replaceAll("​", "");
					if (line.replaceAll("　", "").trim().length == 0) {
						// 비어있는 줄이면 무시
						continue;
					}
					
					// TODO: 공백문자 개수가 아니라, 실제 width 기반으로 고치는 게?
					let left = 0;
					for (let k = 0; k < line.length; k++) {
						if (line[k] == "　") {
							left += 3;
						} else if (line[k] == " ") {
							left += 1;
						} else {
							line = line.substring(k);
							break;
						}
					}
					minLeft = Math.min(left, minLeft);
					
					let right = 0;
					for (let k = line.length - 1; k >= 0; k--) {
						if (line[k] == "　") {
							right += 3;
						} else if (line[k] == " ") {
							right += 1;
						} else {
							line = line.substring(0, k + 1);
							break;
						}
					}
					minRight = Math.min(right, minRight);
					
					lines[j] = prev + line + next;
				}
				text = lines.join("\\N");
				
				const shift = minLeft - minRight;
				if (shift) {
					// 모든 줄에 공통으로 한쪽에 여백이 있을 경우 좌우 이동
					x += style.Fontsize * shift / 8;
					if (style.Alignment % 3 == 2) {
						// 가운데 정렬일 때만 실제 태그에 반영
						moved = true;
					}
				}
			} while (false);
			
			if (AssEvent.rubyPos && text.indexOf("\\furigana") > 0) {
				// 후리가나 설정에 따라 높이 조절
				let fs = style.Fontsize;
				const fsIndex = text.replaceAll("\\fsc", "\\___").indexOf("\\fs");
				if (fsIndex > 0) {
					let textFs = text.substring(fsIndex + 3).split("}")[0].split("\\")[0];
					if (isFinite(textFs)) {
						fs = Number(textFs);
					}
				}
				const add = -(fs * AssEvent.rubyPos);
				if (text.indexOf("\\pos(") > 0) {
					const p1 = text.split("\\pos(");
					const p2 = p1[1].split(")");
					const p3 = p2[0].split(",");
					if (p3.length == 2 && isFinite(p3[0]) && isFinite(p3[1])) {
						p3[1] = Math.round((Number(p3[1]) + add) * 100) / 100;
						p2[0] = p3.join(",");
						p1[1] = p2.join(")");
						text = p1.join("\\pos(");
					}
				} else if (text.indexOf("\\move(") > 0) {
					const p1 = text.split("\\move(");
					const p2 = p1[1].split(")");
					const p3 = p2[0].split(",");
					if (p3.length >= 4 && isFinite(p3[0]) && isFinite(p3[1]) && isFinite(p3[2]) && isFinite(p3[3])) {
						p3[1] = Math.round((Number(p3[1]) + add) * 100) / 100;
						p3[3] = Math.round((Number(p3[3]) + add) * 100) / 100;
						p2[0] = p3.join(",");
						p1[1] = p2.join(")");
						text = p1.join("\\move(");
					}
				} else {
					y += add;
					text = `{\\pos(${ Math.round(x * 100) / 100 },${ Math.round(y * 100) / 100 })}` + text;
				}
			} else if (moved) {
				if (text.indexOf("\\pos(") > 0
				 || text.indexOf("\\move(") > 0
				 || text.indexOf("\\an") > 0
				) {
					// 강제로 pos 태그 잡혀있으면 추가 적용하지 않음
					// an 태그로 정렬 바꾼 경우에도 적용하지 않음
				} else if (text.indexOf("\\pos0") > 0) {
					// \pos0 있을 때도 자동 생성 pos 무시
					let index = text.indexOf("{\\pos0}");
					if (index < 0) {
						index = text.indexOf("\\pos0");
						text = text.substring(0, index) + text.substring(index + 5);
					} else {
						// {\pos0} 말고 다른 내용 없는 경우 중괄호까지 삭제
						text = text.substring(0, index) + text.substring(index + 7);
					}
				} else {
					text = `{\\pos(${ Math.round(x * 100) / 100 },${ Math.round(y * 100) / 100 })}` + text;
				}
			} else {
				// 자동생성 pos 없는데 군더더기 \pos0 지정된 경우
				if (text.indexOf("\\pos0") > 0) {
					// \pos0 있을 때도 자동 생성 pos 무시
					let index = text.indexOf("{\\pos0}");
					if (index < 0) {
						index = text.indexOf("\\pos0");
						text = text.substring(0, index) + text.substring(index + 5);
					} else {
						// {\pos0} 말고 다른 내용 없는 경우 중괄호까지 삭제
						text = text.substring(0, index) + text.substring(index + 7);
					}
				}
			}
		}
		
		// 군더더기 제거
		text = text.replaceAll("{\\ass1}", "").replaceAll("{\\ass0}", "").replaceAll("}{", "");
		
		if (text) {
			// 메인(+유사메인) 홀드에 대해서 줄표 달린 것들 정렬 맞춰주기
			if (AssEvent.useAlignDialogue
			 && style
			 && (   sync.style.startsWith("Default")
				 || sync.style.startsWith("메인")
			    )
			) {
				let hasFurigana = (text.indexOf("\\furigana") > 0);
				let frontTag = "";
				let lines = text;
				if (text.startsWith("{")) {
					const end = text.indexOf("}");
					if (end > 0) {
						frontTag = text.substring(0, end + 1);
						lines = text.substring(end + 1);
					}
				}
				
				// \fs, \fscx 태그 등이 없어서 글씨 크기 유지가 보장될 때 동작
				let hasFs = false;
				lines = lines.split("\\N");
				lines.forEach((line) => {
					if (line.startsWith("{\\furigana")) return;
					if (line.indexOf("\\furifree") > 0) return;
					if (line.indexOf("\\fs") > 0) hasFs = true;
				});
				if (hasFurigana) {
					// 대사 하나에서 furigana 스크립트 여러 개 분리된 경우
					let count = 0;
					lines.forEach((line, i) => {
						if (line.indexOf("\\fscy") < 0) {
							// 투명 줄은 넘기기
							count++;
							return;
						}
						// 후리가나용 줄에 대해서만
						if (fscxs[count]) {
							// 줄표 정렬 공백문자 추가해야 하는 경우
							const index = line.lastIndexOf("{");
							lines[i] = line.substring(0, index) + `{\\fscx${ fscxs[count] }}　` + line.substring(index);
						}
					});
					text = lines.join("\\N");
					if (frontTag) {
						text = (frontTag + text);
					}
					text = text.replaceAll("}{", "");
					
				} else if (!hasFs) {
					const pureLines = [];
					let wasFurigana = false;
					lines.forEach((line, i) => {
						if (line.startsWith("{\\furigana")) {
							wasFurigana = true;
							return;
						}
						if (line.indexOf("\\furifree") > 0) {
							return;
						}
						let pureLine = htmlToText(line.replaceAll("{", "<span ").replaceAll("}", ">"));
						if (pureLine.startsWith("-")) {
							pureLines.push({ i: i, text: pureLine, furigana: (wasFurigana ? i-1 : null) });
						}
						wasFurigana = false;
					});
					if (pureLines.length == 0) {
						// 반각 줄표 없으면 전각 줄표로 재확인
						lines.forEach((line, i) => {
							if (line.startsWith("{\\furigana")) return;
							if (line.indexOf("\\furifree") > 0) return;
							let pureLine = htmlToText(line.replaceAll("{", "<span ").replaceAll("}", ">"));
							if (pureLine.startsWith("－")) {
								pureLines.push({ i: i, text: pureLine });
							}
						});
					}
					// 줄표 달린 게 2개 이상일 때
					if (pureLines.length >= 2) {
						const wStyle = { fontFamily: style.Fontname, fontSize: style.Fontsize + "px", fontWeight: (style.Bold == 0 ? "normal" : "bold") };
						const oneWidth = Subtitle.Width.getOneWidth(wStyle);
						let maxWidth = 0;
						pureLines.forEach((line) => {
							const width = line.width = Subtitle.Width.getWidth(line.text, wStyle);
							maxWidth = Math.max(width, maxWidth);
						});
						pureLines.forEach((line) => {
							let fscx = 0;
							const add = (maxWidth - line.width);
							if (add) {
								fscx = Math.floor(add / oneWidth * 100);
								if (line.furigana) {
									const f = lines[line.furigana];
									const index = f.lastIndexOf("{");
									lines[line.furigana] = f.substring(0, index) + `{\\fscx${ fscx }}　{\\fscx` + f.substring(index + 1);
								}
								lines[line.i] += `{\\fscx${ fscx }}　{${
									((line.i < lines.length - 1) ? "\\fscx" : "") }}`; // 마지막 줄이면 {}으로 끝내기
							}
							fscxs.push(fscx);
						});
						text = lines.join("\\N");
						if (frontTag) {
							text = (frontTag + text);
						}
						text = text.replaceAll("}{", "");
					}
				}
			}
			// 후리가나 구분자 제거
			// 따로 문법 검사는 없지만, 자막 내용물로 이런 문자열을 쓰진 않을 것
			text = text.replaceAll("\\furigana", "").replaceAll("\\furifree", "");
			
			{	// 자체 fadein/out 태그 처리
				const fadeLength = end - start;
				text = text.replaceAll("\\fadein" , `\\fad(${fadeLength},0)`)
				           .replaceAll("\\fadeout", `\\fad(0,${fadeLength})`);
			}
			
			if (sync.origin && sync.origin.skip) {
				// 이쪽으로 빠진 경우 주석 기반 생성물만 있고, 완전 자동 생성물은 사용하지 않음
			} else {
				// 변환을 통한 생성물은 레이어 200 부여
				const event = new AssEvent(start, end, sync.style, text, 200);
				event.origin = sync;
				events.push(event);
			}
		}
		
		texts[i] = text;
	}
	if (sync.origin && sync.origin.preAss) {
		sync.origin.preAss.forEach((ass) => {
			const origin = ass.Text;
			texts.forEach((text, i) => {
				const pos = text.indexOf("\\pos(");
				if (pos > 0) {
					const posEnd = text.indexOf(")", pos);
					if (posEnd > 0) {
						if ((origin.indexOf("\\pos(") > 0) || (origin.indexOf("\\move(") > 0)) {
							// pos/move 지정된 경우 자동 생성 pos 무시
							text = text.substring(0, pos) + text.substring(posEnd + 1);
						}
					}
				}
				if (i == 0) {
					ass.Text = origin.replaceAll("[SMI]", text).replaceAll("}{", "");
				} else {
					const event = new AssEvent(ass.start, ass.end, ass.Style, origin.replaceAll("[SMI]", text).replaceAll("}{", ""), ass.Layer);
					event.owner = ass.owner;
					event.comment = ass.comment;
					events.push(event);
				}
			});
		});
	}
	return events;
}

window.AssPart = Subtitle.AssPart = function(name, format=null, body=[]) {
	this.name = name;
	this.format = format;
	this.body = body;
}
AssPart.prototype.get = function(key) {
	if (this.format) return null;
	for (let i = 0; i < this.body.length; i++) {
		if (this.body[i].key == key) {
			return this.body[i].value;
		}
	}
	return null;
}
AssPart.prototype.set = function(key, value) {
	if (this.format) return;
	for (let i = 0; i < this.body.length; i++) {
		if (this.body[i].key == key) {
			this.body[i].value = value;
			return;
		}
	}
	this.body.push({ key: key, value: value });
}
AssPart.prototype.toText = function(withName=true, withFormat=true) {
	const result = [];
	if (withFormat) {
		if (withName) {
			result.push(`[${this.name}]`);
		}
		if (this.format) {
			result.push("Format: " + this.format.join(", "));
		}
	}
	this.body.forEach((item) => {
		if (typeof item == "string") {
			// 주석
			result.push(item);
			return;
		}
		if (this.format) {
			const value = [];
			for (let j = 0; j < this.format.length; j++) {
				const key = this.format[j];
				if (!item[key]) {
					switch (key) {
						case "Start": item.Start = AssEvent.fromAssTime(item.start); break;
						case "End"  : item.End   = AssEvent.fromAssTime(item.end  ); break;
					}
				}
				value.push(item[key]);
			}
			result.push(`${item.key}: ` + value.join(","));
		} else {
			result.push(`${item.key}: ` + item.value);
		}
	});
	return result.join("\n");
}
AssPart.StylesFormat = ["Name", "Fontname", "Fontsize", "PrimaryColour", "SecondaryColour", "OutlineColour", "BackColour", "Bold", "Italic", "Underline", "StrikeOut", "ScaleX", "ScaleY", "Spacing", "Angle", "BorderStyle", "Outline", "Shadow", "Alignment", "MarginL", "MarginR", "MarginV", "Encoding"];
AssPart.EventsFormat = ["Layer", "Start", "End", "Style", "Name", "MarginL", "MarginR", "MarginV", "Effect", "Text"];

AssEvent.prototype.toText = function(format=AssPart.EventsFormat) {
	const value = [];
	format.forEach((key) => {
		if (key) {
			value.push(this[key]);
		} else {
			value.push("");
		}
	});
	return value.join(",");
}

window.AssFile = Subtitle.AssFile = function(text, width=0, height=0) {
	this.parts = [];
	if (text) {
		this.fromText(text);
	} else {
		const scriptInfo = new AssPart("Script Info");
		scriptInfo.body.push("; Script generated by Jamaker");
		scriptInfo.body.push("; https://github.com/harnenim/Jamaker");
		scriptInfo.body.push({ key: "ScriptType", value: "v4.00+" });
		scriptInfo.body.push({ key: "PlayResX", value: width  ? width  : Subtitle.video.width});
		scriptInfo.body.push({ key: "PlayResY", value: height ? height : Subtitle.video.height });
		scriptInfo.body.push({ key: "WrapStyle", value: "2" });
		scriptInfo.body.push({ key: "ScaledBorderAndShadow", value: "yes" });
		/*
		// TODO: 제작자 설정 만들 것
		if (Subtitle.maker) {
			scriptInfo.body.push({ key: "Original Script", value: Subtitle.maker });
		}
		*/
		this.parts.push(scriptInfo);
		
		this.parts.push(new AssPart("V4+ Styles", AssPart.StylesFormat));
		this.parts.push(new AssPart("Events"    , AssPart.EventsFormat));
	}
}
AssFile.prototype.toText = function(usedStylesOnly=false) {
	const styles = this.getStyles();
	const stylesBody = styles.body;
	if (usedStylesOnly) {
		// 실제 쓰이는 스타일만 남겨서 저장
		const usedStyles = {};
		this.getEvents().body.forEach((event) => {
			usedStyles[event.Style] = true;
		});
		styles.body = [];
		stylesBody.forEach((style) => {
			if (usedStyles[style.Name]) {
				styles.body.push(style);
			}
		});
	}
	const result = [];
	this.parts.forEach((part) => {
		if (part.body.length) {
			result.push(part.toText());
		}
	});
	if (usedStylesOnly) {
		// 원래 스타일 복원
		styles.body = stylesBody;
	}
	return result.join("\n\n");
}
AssFile.prototype.fromText = function(text) {
	const lines = text.replaceAll("\r\n", "\n").split("\n");
	
	let part = null;
	lines.forEach((line) => {
		if (!line) return;
		
		if (line.startsWith('[') && line.endsWith(']')) {
			// 파트 시작
			this.parts.push(part = new AssPart(line.substring(1, line.length - 1)));
			
		} else if (part) {
			// 파트 내용물
			if (line.startsWith(";")) {
				// 주석
				part.body.push(line);
				return;
			}
			
			const colon = line.indexOf(":");
			if (colon < 0) return;
			
			const key = line.substring(0, colon).trim();
			let value = line.substring(colon + 1).trim();
			
			if (part.format) {
				// 포맷 지정된 경우
				value = value.split(",");
				if (value.length > part.format.length) {
					// 마지막 Text에 쉼표 들어가서 분리됐으면 다시 합쳐줌
					value[part.format.length - 1] = value.slice(part.format.length - 1).join(",");
					value.length = part.format.length;
				}
				if (part.name == "Events") {
					// 형 변환 필요?
				}
				const isStyle = part.name == "V4+ Styles";
				const isEvent = part.name == "Events";
				
				const item = isEvent ? new AssEvent() : {};
				item.key = key;
				
				part.format.forEach((key, j) => {
					let v = value[j];
					if (isStyle && isFinite(v)) {
						v = Number(v);
					}
					item[key] = v;
					
					if (isEvent) {
						if (isFinite(v)) {
							switch (key) {
								case "Layer":
								case "start":
								case "end":
								case "MarginL":
								case "MarginR":
								case "MarginV":
									item[key] = Number(v);
									break;
							}
							switch (key) {
								case "start": item.Start = AssEvent.toAssTime(item.start, true); break;
								case "end"  : item.End   = AssEvent.toAssTime(item.end  , true); break;
							}
						} else {
							switch (key) {
								case "Start": item.start = AssEvent.fromAssTime(v, true); break;
								case "End"  : item.end   = AssEvent.fromAssTime(v, true); break;
							}
						}
					}
				});
				part.body.push(item);
				
			} else {
				// 포맷 지정 안 된 경우
				if (line.startsWith("Format:")) {
					// 포맷 설정인 경우
					part.format = line.substring(7).trim().split(",");
					for (let j = 0; j < part.format.length; j++) {
						part.format[j] = part.format[j].trim();
					}
				} else {
					// 키-값 파트인 경우
					part.body.push({ key: key, value: value });
				}
			}
		}
	});
	return this;
}
AssFile.prototype.addFromSyncs = function(syncs, styleName) {
	let playResX = 1920;
	let playResY = 1080;
	const infoPart = this.getInfo();
	infoPart.body.forEach((info) => {
		switch (info.key) {
			case "PlayResX": playResX = Number(info.value); break;
			case "PlayResY": playResY = Number(info.value); break;
		}
	});
	
	const style = (typeof styleName == "string") ? this.getStyle(styleName) : styleName;
	if (style) {
		let x = 0;
		let y = 0;
		switch (style.Alignment % 3) {
			case 0: x = playResX - style.MarginR; break;
			case 1: x = style.MarginL; break;
			case 2: x = (playResX + style.MarginL - style.MarginR) / 2; break;
		}
		switch (Math.floor((style.Alignment - 1) / 3)) {
			case 0: y = playResY - style.MarginV; break;
			case 1: y = playResY / 2; break;
			case 2: y = style.MarginV; break;
		}
		// 후리가나 등 겹치는 항목을 생성할 경우 위치 고정
		style.pos = [x, y, playResX, playResY];
	}
	
	const part = this.getEvents();
	let ti = 0;
	syncs.forEach((sync) => {
		sync.style = styleName;
		const events = AssEvent.fromSync(sync, style);
		events.forEach((event) => {
			const parts = event.Text.split("{");
			let isEmpty = (parts[0].replaceAll("　", "").trim().length == 0);
			
			if (isEmpty) {
				for (let i = 1; i < parts.length; i++) {
					const part = parts[i];
					const index = part.indexOf("}");
					if (index >= 0) {
						if (part.substring(index + 1).replaceAll("　", "").trim().length > 0) {
							isEmpty = false;
							break;
						}
					}
				}
				if (isEmpty) return;
			}
			
			part.body.push(event);
		});
	});
}
AssFile.prototype.toSyncs = function() {
	let part = null;
	for (let i = 0; i < this.parts.length; i++) {
		if (this.parts[i].name == "Events") {
			part = this.parts[i];
			break;
		}
	}
	
	const result = [];
	if (part) {
		part.body.forEach((sync) => {
			result.push(sync[1]);
		});
	}
	return result;
}
AssFile.prototype.getPart = function(name) {
	for (let i = 0; i < this.parts.length; i++) {
		if (this.parts[i].name == name) {
			return this.parts[i];
		}
	}
	return null;
}
AssFile.prototype.getInfo = function(withGenerate=false) {
	let part = this.getPart("Script Info");
	if (part == null && withGenerate) {
		part = new AssPart("Script Info");
		this.parts.push(part);
	}
	return part;
}
AssFile.prototype.getStyles = function() {
	let part = this.getPart("V4+ Styles");
	if (part == null) {
		part = new AssPart("V4+ Styles", AssPart.StylesFormat);
		this.parts.push(part);
	}
	return part;
}
AssFile.prototype.getEvents = function() {
	let part = this.getPart("Events");
	if (part == null) {
		part = new AssPart("Events", AssPart.EventsFormat);
		this.parts.push(part);
	}
	return part;
}
AssFile.prototype.getStyle = function(name) {
	const stylesPart = this.getStyles();
	for (let i = 0; i < stylesPart.body.length; i++) {
		const style = stylesPart.body[i];
		if (style.Name == name) {
			return style;
		}
	}
	return null;
}
AssFile.prototype.addStyle = function(name, style, origin=null) {
	style = JSON.parse(JSON.stringify(style));
	style.key = "Style";
	style.Name = name;
	style.Encoding = 1;
	style.origin = origin;
	
	if (!style.Fontname) style.Fontname = Subtitle.DefaultStyle.Fontname;
	style.Bold        = style.Bold        ? -1 : 0;
	style.Italic      = style.Italic      ? -1 : 0;
	style.Underline   = style.Underline   ? -1 : 0;
	style.StrikeOut   = style.StrikeOut   ? -1 : 0;
	style.BorderStyle = style.BorderStyle ?  3 : 1;
	
	{ let fc = (style.PrimaryColour   + (511 - style.PrimaryOpacity  ).toString(16).substring(1)).toUpperCase(); style.PrimaryColour   = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	{ let fc = (style.SecondaryColour + (511 - style.SecondaryOpacity).toString(16).substring(1)).toUpperCase(); style.SecondaryColour = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	{ let fc = (style.OutlineColour   + (511 - style.OutlineOpacity  ).toString(16).substring(1)).toUpperCase(); style.OutlineColour   = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	{ let fc = (style.BackColour      + (511 - style.BackOpacity     ).toString(16).substring(1)).toUpperCase(); style.BackColour      = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	
	this.getStyles().body.push(style);
}

AssFile.prototype.fromSync =
AssFile.prototype.fromSyncs = function(syncs, style) {
	let part = null;
	for (let i = 0; i < this.parts.length; i++) {
		if (this.parts[i].name == "Events") {
			part = this.parts[i];
			break;
		}
	}
	if (!part) {
		part = new AssPart("Events", AssPart.EventsFormat);
	}
	
	part.body = [];
	syncs.forEach((sync) => {
		sync.style = style;
		
		const event = new AssEvent().fromSync(sync);
		const parts = event.Text.split("{");
		let isEmpty = (parts[0].replaceAll("　", "").trim().length == 0);
		
		if (isEmpty) {
			for (let i = 1; i < parts.length; i++) {
				const part = parts[i];
				const index = part.indexOf("}");
				if (index >= 0) {
					if (part.substring(index + 1).replaceAll("　", "").trim().length > 0) {
						isEmpty = false;
						break;
					}
				}
			}
			if (isEmpty) return;
		}
		
		part.body.push(event);
	});
	return this;
}


/******* SMI *******/

window.Smi = Subtitle.Smi = function(start, syncType, text) {
	this.start = start ? Math.round(start) : 0;
	this.syncType = syncType ? syncType : SyncType.normal;
	this.text = text ? text : "";
}
window.TypeParser = Smi.TypeParser = {};
TypeParser[SyncType.normal] = "";
TypeParser[SyncType.frame] = " ";
TypeParser[SyncType.inner] = "\t";
TypeParser[SyncType.split] = "  ";
Smi.syncPreset = "<Sync Start={sync}><P Class=KRCC{type}>";
Smi.flowForced = true;

Smi.prototype.toText = function(jmk=0) {
	if (this.syncType == SyncType.comment) { // Normalize 시에만 존재
		return `<!--${ this.text }-->`;
	}
	if (jmk > 0) {
		if (jmk == 1) {
			return `<Sync Start=${this.start}${ TypeParser[this.syncType] }>\n` + this.text;
		} else {
			return `​${this.start}${ TypeParser[this.syncType] }\n` + this.text;
		}
	}
	return Smi.syncPreset.replaceAll("{sync}", this.start).replaceAll("{type}", TypeParser[this.syncType]) + "\n" + this.text;
}
Smi.smisToText = (smis, jmk=0) => {
	let result = "";
	if (jmk < 0) {
		// 중복 싱크 제거
		let last = "";
		smis.forEach((smi) => {
			if (smi.text == last) return;
			result += smi.toText(jmk) + "\n";
			last = smi.text;
		});
	} else {
		smis.forEach((smi) => {
			result += smi.toText(jmk) + "\n";
		});
	}
	return result;
}
Smi.prototype.isEmpty = function() {
	return (this.text.replaceAll("&nbsp;", "").trim().length == 0);
}

const colorMap = { white: "FFFFFF" }
window.sToAttrColor = function(soColor) {
	if (typeof soColor != 'string') {
		return "FFFFFF";
	}
	if (soColor.length == 6 && /^[a-fA-F0-9]{6}$/.test(soColor)) {
		return soColor;
	}
	if (soColor.length == 7 && /^#[a-fA-F0-9]{6}$/.test(soColor)) {
		return soColor.substring(1);
	}
	let color = colorMap[soColor];
	if (color) {
		return color;
	}
	const canvas = Subtitle.canvas ?? (Subtitle.canvas = document.createElement("canvas"));
	const ctx = canvas.getContext("2d");
	ctx.fillStyle = "#FFFFFF"; // 기본값
	ctx.fillStyle = soColor;
	color = ctx.fillStyle.substring(1).toUpperCase();
	if (color == "FFFFFF") {
		// 유효하지 않은 색상값
		return (colorMap[soColor] = soColor);
	}
	return (colorMap[soColor] = color);
}
Smi.colorToAttr = (soColor) => {
	return sToAttrColor(soColor);
}
Smi.colorFromAttr = (attrColor) => {
	return ((attrColor.length == 6) ? "#" : "") + attrColor;
}

Smi.Status = function() {
	this.b = 0;
	this.i = 0;
	this.u = 0;
	this.s = 0;
	this.fs = [];
	this.fn = [];
	this.fc = [];
	this.ass = []; // ASS 변환 시에만 쓰이는 속성
	this.fade = [];
	this.flow = [];
	this.shake = [];
	this.typing = [];
	this.fontAttrs = [];
}
Smi.Status.prototype.setB = function(isOpen) {
	if (isOpen) this.b++;
	else if (this.b > 0) this.b--;
	return this;
}
Smi.Status.prototype.setI = function(isOpen) {
	if (isOpen) this.i++;
	else if (this.i > 0) this.i--;
	return this;
}
Smi.Status.prototype.setU = function(isOpen) {
	if (isOpen) this.u++;
	else if (this.u > 0) this.u--;
	return this;
}
Smi.Status.prototype.setS = function(isOpen) {
	if (isOpen) this.s++;
	else if (this.s > 0) this.s--;
	return this;
}
Smi.Status.prototype.setFont = function(attrs) {
	if (attrs != null) {
		const thisAttrs = [];
		attrs.forEach((orig, i) => {
			thisAttrs.push(orig[0]);
			switch (orig[0]) {
				case "size": {
					if (isFinite(orig[1])) {
						this.fs.push(Number(orig[1]));
					}
					break;
				}
				case "face": {
					this.fn.push(orig[1]);
					break;
				}
				case "color": {
					this.fc.push(sToAttrColor(orig[1]));
					break;
				}
				case "ass": {
					this.ass.push(orig[1]);
					break;
				}
				case "fade": {
					let fade = orig[1];
					if (fade == "in") {
						fade = 1;
					} else if (fade == "out") {
						fade = -1;
					} else {
						if (typeof fade == "string") {
							if (fade[0] == "#") {
								if (fade.length == 7) {
									// 16진수 맞는지 확인
									if (!isFinite("0x" + fade.substring(1))) {
										fade = 0;
									}
								} else if (fade.length == 15 && fade[7] == "~" && fade[8] == "#") {
									// 16진수 맞는지 확인
									if (!isFinite("0x" + fade.substring(1, 7))
											|| !isFinite("0x" + fade.substring(9))
									) {
										fade = 0;
									}
								} else {
									fade = 0;
								}
							} else if (fade.endsWith("%")) {
								// 숫자% 맞는지 확인
								if (!isFinite(fade.substring(0, fade.length - 1))) {
									fade = 0;
								}
							} else {
								fade = 0;
							}
						} else {
							fade = 0;
						}
					}
					this.fade.push(fade);
					break;
				}
				case "flow": {
					let flow = { width: 60, from: 0, to: 0, span: 1 };
					if (orig[1]) {
						const attr = orig[1].split(",");
						if (isFinite(attr[0])) flow.width = Number(attr[0]);
						if (isFinite(attr[1])) flow.from = flow.to = Number(attr[1]);
						if (isFinite(attr[2])) flow.to   = Number(attr[2]);
						if (isFinite(attr[3])) flow.span = Number(attr[3]);
						if (flow.width < 1) flow.width = 60;
						if (flow.from  < 1) flow.from  = 0;
						if (flow.to    < 1) flow.to    = 0;
						if (flow.span  < 1) flow.span  = 1;
					}
					this.flow.push(flow);
					break;
				}
				case "shake": {
					const shake = { ms: 125, size: 2 };
					if (orig[1]) {
						const attr = orig[1].split(",");
						if (isFinite(attr[0])) shake.ms   = Number(attr[0]);
						if (isFinite(attr[1])) shake.size = Number(attr[1]);
						if (shake.ms   < 1  ) shake.ms   = 1  ;
						if (shake.size < 0.1) shake.size = 0.1;
					}
					this.shake.push(shake);
					break;
				}
				case "typing": {
					const attr = orig[1].split(' ');
					const mode = attr[0];
					let match = null;
					let tAttr = null;
					
					if (mode.startsWith("character")) {
						if (mode == "character") {
							tAttr = new Attr.TypingAttr(Typing.Mode.character);
							
						} else if (mode.length == 11) {
							const s = ((mode[ 9] == '(') ? 1 : ((mode[ 9] == '[') ? 0 : -1));
							const e = ((mode[10] == ')') ? 1 : ((mode[10] == ']') ? 0 : -1));
							if (s > -1 && e > -1) {
								tAttr = new Attr.TypingAttr(Typing.Mode.character, s, e);
							}
							
						} else if (match = /character\(([0-9]+),([0-9]+)\)/.exec(mode)) {
							tAttr = new Attr.TypingAttr(Typing.Mode.character, Number(match[1]), Number(match[2]));
						}
						
					} else if (mode == "typewriter") {
						tAttr = new Attr.TypingAttr(Typing.Mode.typewriter);
						
					} else if (match = /typewriter\(([0-9]+),([0-9]+)\)/.exec(mode)) {
						tAttr = new Attr.TypingAttr(Typing.Mode.typewriter, Number(match[1]), Number(match[2]));
						
					} else if (mode.startsWith("keyboard")) {
						if (mode == "keyboard") {
							tAttr = new Attr.TypingAttr(Typing.Mode.keyboard);
							
						} else if (mode.length == 10) {
							const s = ((mode[8] == '(') ? 1 : ((mode[8] == '[') ? 0 : -1));
							const e = ((mode[9] == ')') ? 1 : ((mode[9] == ']') ? 0 : -1));
							if (s > -1 && e > -1) {
								tAttr = new Attr.TypingAttr(Typing.Mode.keyboard, s, e);
							}
							
						} else if (match = /keyboard\(([0-9]+),([0-9]+)\)/.exec(mode)) {
							tAttr = new Attr.TypingAttr(Typing.Mode.keyboard, Number(match[1]), Number(match[2]));
						}
					}
					
					if (tAttr == null) {
						thisAttrs[i] = "";
					} else {
						if (attr.length > 1) {
							switch (attr[1]) {
								case "invisible":
									tAttr.cursor = Typing.Cursor.invisible;
									break;
								case "visible":
									tAttr.cursor = Typing.Cursor.visible;
									break;
								case "hangeul":
									tAttr.cursor = Typing.Cursor.hangeul;
									break;
							}
						}
						this.typing.push(tAttr);
					}
					break;
				}
			}
		});
		this.fontAttrs.push(thisAttrs);
		
	} else if (this.fontAttrs != null && this.fontAttrs.length) {
		this.fontAttrs[this.fontAttrs.length - 1].forEach((attr) => {
			switch (attr) {
				case "size":
					this.fs.pop();
					break;
				case "face":
					this.fn.pop();
					break;
				case "color":
					this.fc.pop();
					break;
				case "ass":
					this.ass.pop();
					break;
				case "fade":
					this.fade.pop();
					break;
				case "flow":
					this.flow.pop();
					break;
				case "shake":
					this.shake.pop();
					break;
				case "typing":
					this.typing.pop();
					break;
			}
		});
		this.fontAttrs.pop();
	}
	return this;
}
Smi.setStyle = (attr, status) => {
	attr.b = status.b > 0;
	attr.i = status.i > 0;
	attr.u = status.u > 0;
	attr.s = status.s > 0;
	attr.fs     = (status.fs    .length > 0) ? status.fs    [status.fs    .length - 1] : 0;
	attr.fn     = (status.fn    .length > 0) ? status.fn    [status.fn    .length - 1] : "";
	attr.fc     = (status.fc    .length > 0) ? status.fc    [status.fc    .length - 1] : "";
	attr.ass    = (status.ass   .length > 0) ? status.ass   [status.ass   .length - 1] : null;
	attr.fade   = (status.fade  .length > 0) ? status.fade  [status.fade  .length - 1] : 0;
	attr.flow   = (status.flow  .length > 0) ? status.flow  [status.flow  .length - 1] : null;
	attr.shake  = (status.shake .length > 0) ? status.shake [status.shake .length - 1] : null;
	attr.typing = (status.typing.length > 0) ? status.typing[status.typing.length - 1] : null;
}
Smi.setFurigana = (attr, furigana) => {
	attr.furigana = furigana ? furigana : null;
}
/**
 * <RUBY> 태그 내에 속성 여러 개일 때 문제 생겨서 재개발
 */
Smi.toAttrs = (text) => {
	const status = new Smi.Status();
	let last = new Attr();
	let attrs = [last];
	const result = attrs;
	let ruby = null;
	
	let state = null;
	
	let tag = null;
	let attr = null;
	let value = null;
	
	let isFirst = true;
	function openTag() {
		const hadAss = (typeof last.ass == "string");
		switch (tag.name.toUpperCase()) {
			case "B":
				// 원래 텍스트 비었으면 군더더기 없이 하려고 했는데
				// 태그 여닫은 순서는 기억하는 게 좋을 것 같음
				// ... 아닌가?
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setB(true));
				break;
			case "I":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setI(true));
				break;
			case "U":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setU(true));
				break;
			case "S":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setS(true));
				break;
			case "FONT": {
				let attrAdded = false;
				{	// <font> 태그는 텍스트 없어도 다른 속성 필요할 수 있음
					attrs.push(last = new Attr());
					attrAdded = true;
				}
				{
					const attrs = [];
					for (let name in tag.attrs) {
						attrs.push([name, tag.attrs[name]]);
						if (!attrAdded && name.toUpperCase() == "ASS") {
							if (!isFirst) {
								attrs.push(last = new Attr());
							}
							attrAdded = true;
						}
					}
					Smi.setStyle(last, status.setFont(attrs));
				}
				break;
			}
			case "RUBY":
				if (last.text.length == 0) {
					if (!(ruby && ruby.rp)) attrs.pop();
				}
				result.push(ruby = {
						attrs: attrs = [last = new Attr()]
					,	furigana: []
				});
				Smi.setStyle(last, status);
				break;
			case "RT":
				if (!ruby) break;
				if (last.text.length == 0) {
					if (!ruby.rp) attrs.pop();
				}
				(attrs = ruby.furigana).push(last = new Attr()); // 후리가나는 상위 리스트에 넣지 않음
				Smi.setStyle(last, status);
				break;
			case "RP":
				if (!ruby) break;
				if (last.text.length == 0) {
					if (!ruby.rp) attrs.pop();
				}
				ruby.rp = true;
				last = new Attr(); // <RP> 태그는 정크 처리
				Smi.setStyle(last, status);
				break;
			case "BR":
				last.text += "\n";
				break;
		}
		tag = null;
		isFirst = false;
	}
	function closeTag(tagName) {
		const hadAss = (typeof last.ass == "string");
		switch (tagName.toUpperCase()) {
			case "B":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setB(false));
				break;
			case "I":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setI(false));
				break;
			case "U":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setU(false));
				break;
			case "S":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setS(false));
				break;
			case "FONT":
				if (hadAss || last.text.length > 0) {
					attrs.push(last = new Attr());
				}
				Smi.setStyle(last, status.setFont(null));
				break;
			case "RUBY":
				if (!ruby) break;
				if (last.text.length == 0) {
					if (!ruby.rp) attrs.pop();
				}
				(attrs = result).push(last = new Attr());
				Smi.setStyle(last, status);
				ruby = null;
				break;
			case "RT":
				if (!ruby) break;
				if (last.text.length == 0) {
					if (!ruby.rp) attrs.pop();
				}
				(attrs = ruby.attrs).push(last = new Attr());
				Smi.setStyle(last, status);
				break;
			case "RP":
				if (!ruby) break;
				ruby.rp = false;
				(attrs = ruby.furigana).push(last = new Attr());
				Smi.setStyle(last, status);
				break;
			default:
				break;
		}
	}
	
	let commentStart = 0;
	for (let pos = 0; pos < text.length; pos++) {
		const c = text[pos];
		
		switch (state) {
			case '/': { // 태그?!
				state = '<';
				if (c == '/') { // 종료 태그 시작일 경우
					const end = text.indexOf('>', pos);
					if (end < 0) {
						// 태그 끝이 없음
						pos = text.length;
						break;
					}
					closeTag(text.substring(pos + 1, end));
					pos = end;
					state = null;
					break;
				}
				// 종료 태그 아닐 경우 아래로 이어서 진행
				tag = { name: "", attrs: {} };
			}
			case '<': { // 태그명
				switch (c) {
					case '>': { // 태그 종료
						openTag();
						state = null;
						break;
					}
					case ' ':
					case '\t': { // 태그명 끝
						state = '>';
						break;
					}
					default: {
						tag.name += c;
						break;
					}
				}
				break;
			}
			case '>': { // 태그 내
				switch (c) {
					case '>': { // 태그 종료
						openTag();
						state = null;
						break;
					}
					case ' ': 
					case '\t':
					case '<':
					case '&': {
						break;
					}
					default: { // 속성명 시작
						attr = c;
						state = 'a';
						break;
					}
				}
				break;
			}
			case 'a': { // 속성명
				switch (c) {
					case '>': { // 태그 종료
						tag.attrs[attr] = attr;
						openTag();
						state = null;
						break;
					}
					case '=': { // 속성값 시작
						state = '=';
						value = "";
						break;
					}
					case ' ':
					case '\t': { // 일단은 속성이 끝나지 않을 걸로 간주
						state = '`';
						break;
					}
					default: {
						attr += c;
					}
				}
				break;
			}
			case '`': { // 속성명+공백문자
				switch (c) {
					case '>': { // 태그 종료
						tag.attrs[attr] = attr;
						openTag();
						state = null;
						break;
					}
					case '=': { // 속성값 시작
						state = '=';
						break;
					}
					case ' ':
					case '\t': { // 일단은 속성이 끝나지 않을 걸로 간주
						break;
					}
					default: { // 속성값 없는 속성으로 확정, 새 속성 시작
						tag.attrs[attr] = attr;
						attr = c;
						state = 'a';
					}
				}
				break;
			}
			case '=': { // 속성값 시작 전
				switch (c) {
					case '>': { // 태그 종료
						tag.attrs[attr] = "";
						openTag();
						state = null;
						break;
					}
					case '"': { // 속성값 따옴표 시작
						value = "";
						state = '"';
						break;
					}
					case "'": { // 속성값 따옴표 시작
						value = "";
						state = "'";
						break;
					}
					case ' ': { // 일단은 속성이 끝나지 않을 걸로 간주
						break;
					}
					case '\t': {
						break;
					}
					default: {
						value = c;
						state = '~';
					}
				}
				break;
			}
			case '~': { // 따옴표 없는 속성값
				switch (c) {
					case '>': { // 태그 종료
						tag.attrs[attr] = value;
						openTag();
						state = null;
						break;
					}
					case ' ':
					case '\t': { // 속성 종료
						tag.attrs[attr] = value;
						state = '>';
						break;
					}
					default: {
						value += c;
					}
				}
				break;
			}
			case '"': {
				switch (c) {
					case '"': { // 속성 종료
						tag.attrs[attr] = value;
						state = '>';
						break;
					}
					default: {
						value += c;
					}
				}
				break;
			}
			case "'": {
				switch (c) {
					case "'": { // 속성 종료
						tag.attrs[attr] = value;
						state = '>';
						break;
					}
					default: {
						value += c;
					}
				}
				break;
			}
			case '!': { // 주석
				if ((pos + 3 <= text.length) && (text.substring(pos, pos+3) == "-->")) {
					if (commentStart == 0) {
						// 주석은 첫 항목이어야 함
						last.comment = text.substring(0, pos + 3);
						result.push(last = new Attr());
					}
					state = null;
					pos += 2;
				}
				break;
			}
			default: { // 텍스트
				switch (c) {
					case '<': {
						if ((pos + 4 <= text.length) && (text.substring(pos, pos+4) == "<!--")) {
							// 주석 시작
							commentStart = pos;
							state = '!';
							pos += 3;
						} else {
							// 태그 시작
							state = '/';
						}
						break;
					}
					case '\n': { // 줄바꿈 무자 무시
						break;
					}
					default: {
						last.text += c;
					}
				}
			}
		}
	}
	result.forEach((item) => {
		// &amp; 같은 문자 처리
		if (item.attrs) {
			let subAttrs = item.attrs;
			for (let j = 0; j < subAttrs.length; j++) {
				subAttrs[j].text = htmlToText(subAttrs[j].text);
			}
			subAttrs = item.furigana;
			for (let j = 0; j < subAttrs.length; j++) {
				subAttrs[j].text = htmlToText(subAttrs[j].text);
			}
		} else {
			item.text = htmlToText(item.text);
		}
	});
	
	return result;
}
Smi.prototype.toAttrs = function(keepTags=true) {
	return Smi.toAttrs(this.text.replaceAll("\t", "\n"), keepTags);
}
Smi.prototype.fromAttrs = function(attrs, forConvert=false) {
	let text = "";
	// 주석 살려야 되는지 확인
	if (forConvert) {
		// 주석에 줄바꿈 있을 수 있어서 따로 처리해줘야 함
		for (let i = 0; i < attrs.length; i++) {
			if (attrs[i].comment) {
				text += attrs[i].comment;
			} else {
				break;
			}
		}
	}
	text += Smi.fromAttrs(attrs, 0, true, forConvert).replaceAll("\n", "<br>");
	this.text = text;
	return this;
}
Smi.fromAttrs = (attrs, fontSize=0, checkRuby=true, forConvert=false) => { // fontSize를 넣으면 html로 % 크기 출력
	let text = "";
	
	// 후리가나 먼저 처리
	let rubyEnd = 0;
	if (checkRuby) {
		attrs.forEach((attr, i) => {
			if (attr.attrs) {
				let furiLen = 0;
				attr.furigana.forEach((f) => { // 높이 맞추기용 공백인 경우 <RP>가 없어야 함
					furiLen += f.text.replaceAll("　", "").trim().length;
				});
				text += Smi.fromAttrs(attrs.slice(rubyEnd, i), 0, false, forConvert)
					+ "<RUBY>"
						+ Smi.fromAttrs(attr.attrs, fontSize, false, forConvert)
						+ (furiLen ? ("<RT><RP>(</RP>" + Smi.fromAttrs(attr.furigana, fontSize, false, forConvert) + "<RP>)</RP></RT>") : "<RT>　</RT>")
					+ "</RUBY>";
				rubyEnd = i + 1;
			}
		});
	}
	
	for (let i = rubyEnd; i < attrs.length; i++) {
		const attr = attrs[i];
		
		// 가장 바깥에서 감쌀 수 있는 태그 찾기
		let bLen  = 0; if (attr.b) for (bLen = 1; i + bLen < attrs.length; bLen++) { if (!attrs[i + bLen].b) break; }
		let iLen  = 0; if (attr.i) for (iLen = 1; i + iLen < attrs.length; iLen++) { if (!attrs[i + iLen].i) break; }
		let uLen  = 0; if (attr.u) for (uLen = 1; i + uLen < attrs.length; uLen++) { if (!attrs[i + uLen].u) break; }
		let sLen  = 0; if (attr.s) for (sLen = 1; i + sLen < attrs.length; sLen++) { if (!attrs[i + sLen].s) break; }
		let fsLen = 0;
		if (attr.fs) {
			fsLen = 1;
			let tLen = 0;
			for (let j = 0; i + j < attrs.length; j++) {
				const sAttr = attrs[i + j];
				if (!sAttr.fs) {
					// 속성이 사라지면 끊기
					if (tLen == 0) {
						// 실제 쓰인 게 없으면 무시
						fsLen = 0;
					}
					break;
				}
				if (sAttr.fs == attr.fs) {
					// 속성이 같은 게 있으면 감싸지는 걸로 처리
					fsLen = j + 1;
				}
				// 실제로 해당 속성이 쓰인 문자열 길이 확인
				tLen += sAttr.text.length;
			}
		}
		let fnLen = 0;
		if (attr.fn) {
			fnLen = 1;
			let tLen = 0;
			for (let j = 0; i + j < attrs.length; j++) {
				const sAttr = attrs[i + j];
				if (!sAttr.fn) {
					if (tLen == 0) fnLen = 0;
					break;
				}
				if (sAttr.fn == attr.fn) fnLen = j + 1;
				tLen += sAttr.text.length;
			}
		}
		let fcLen = 0;
		if (attr.fc) {
			fcLen = 1;
			let tLen = 0;
			for (let j = 0; i + j < attrs.length; j++) {
				const sAttr = attrs[i + j];
				if (!sAttr.fc) {
					if (tLen == 0) fcLen = 0;
					break;
				}
				if (sAttr.fc == attr.fc) fcLen = j + 1;
				tLen += sAttr.text.length;
			}
		}
		let useAss = false;
		let assLen = 0;
		if (forConvert && (typeof attr.ass == "string")) {
			useAss = true;
			assLen = 1;
			let tLen = 0;
			for (let j = 0; i + j < attrs.length; j++) {
				const sAttr = attrs[i + j];
				if (!sAttr.ass) {
					break;
				}
				if (sAttr.ass == attr.ass) assLen = j + 1;
				tLen += sAttr.text.length;
			}
		}
		let fadeLen   = 0; if (attr.fade  ) for (fadeLen   = 1; i + fadeLen   < attrs.length; fadeLen++  ) { if (!attrs[i + fadeLen  ].fade  ) break; }
		let flowLen   = 0; if (attr.flow  ) for (flowLen   = 1; i + flowLen   < attrs.length; flowLen++  ) { if (!attrs[i + flowLen  ].flow  ) break; }
		let shakeLen  = 0; if (attr.shake ) for (shakeLen  = 1; i + shakeLen  < attrs.length; shakeLen++ ) { if (!attrs[i + shakeLen ].shake ) break; }
		let typingLen = 0; if (attr.typing) for (typingLen = 1; i + typingLen < attrs.length; typingLen++) { if (!attrs[i + typingLen].typing) break; }
		
		let len = 0;
		let limit = 1;
		let tag = null;
		let font = [];
		if (sLen      >= limit) { limit = len = sLen ; tag = "S"; }
		if (uLen      >= limit) { limit = len = uLen ; tag = "U"; }
		if (iLen      >= limit) { limit = len = iLen ; tag = "I"; }
		if (bLen      >= limit) { limit = len = bLen ; tag = "B"; }
		if (fsLen     >= limit) { limit = len = fsLen; tag = "FONT"; font.push("fs") }
		if (fnLen     >= limit) { tag = "FONT"; (fnLen     > len) ? (font = ["fn"    ]) : font.push("fn"    ); limit = len = fnLen    ; }
		if (fcLen     >= limit) { tag = "FONT"; (fcLen     > len) ? (font = ["fc"    ]) : font.push("fc"    ); limit = len = fcLen    ; }
		if (fadeLen   >= limit) { tag = "FONT"; (fadeLen   > len) ? (font = ["fade"  ]) : font.push("fade"  ); limit = len = fadeLen  ; }
		if (flowLen   >= limit) { tag = "FONT"; (flowLen   > len) ? (font = ["flow"  ]) : font.push("flow"  ); limit = len = flowLen  ; }
		if (shakeLen  >= limit) { tag = "FONT"; (shakeLen  > len) ? (font = ["shake" ]) : font.push("shake" ); limit = len = shakeLen ; }
		if (typingLen >= limit) { tag = "FONT"; (typingLen > len) ? (font = ["typing"]) : font.push("typing"); limit = len = typingLen; }
		if (len == 0) {
			if (useAss) {
				limit = len = assLen;
				tag = "FONT";
				(assLen > len) ? (font = ["ass"]) : font.push("ass");
			} else {
				len = 1;
			}
		}
		
		const subAttrs = [];
		for (let j = 0; j < len; j++) {
			subAttrs.push(attrs[i + j].clone());
		}
		
		if (tag) {
			let opener = `<${tag}>`;
			let closer = `</${tag}>`;
			
			switch (tag) {
				case "S": {
					for (let j = 0; j < len; j++) { subAttrs[j].s = false; }
					break;
				}
				case "U": {
					for (let j = 0; j < len; j++) { subAttrs[j].u = false; }
					break;
				}
				case "I": {
					for (let j = 0; j < len; j++) { subAttrs[j].i = false; }
					break;
				}
				case "B": {
					for (let j = 0; j < len; j++) { subAttrs[j].b = false; }
					break;
				}
				case "FONT": {
					opener = "<FONT";
					
					// TODO: 정말 <FONT> 태그를 생성해야 하는 유의미한 값인지 내용물 재확인 필요?
					
					font.forEach((key) => {
						switch (key) {
							case "fs"    : {
								if (fontSize) {
									opener += ` style="font-size: ${ attr.fs / fontSize * 100 }%;"`;
								} else {
									opener += ` size="${ attr.fs }"`;
								}
								break;
							}
							case "fn"    : { opener += ` face="${   attr.fn }"`; break; }
							case "fc"    : { opener += ` color="${  Smi.colorFromAttr(attr.fc) }"`; break; }
							case "fade"  : { opener += ` fade="${   (attr.fade == 1 ? "in" : (attr.fade == -1 ? "out" : attr.fade)) }"`; break; }
							case "flow"  : { opener += ` flow="${   attr.flow.width },${ attr.flow.from },${ attr.flow.to },${ attr.flow.span }"`; break; }
							case "shake" : { opener += ` shake="${  attr.shake.ms },${ attr.shake.size }"`; break; }
							case "typing": { opener += ` typing="${ Typing.Mode.toString[attr.typing.mode] }(${ attr.typing.start },${ attr.typing.end }) ${ Typing.Cursor.toString[attr.typing.cursor] }"`; break; }
							case "ass"   : { opener += ` ass="${    attr.ass }"`; break; }
						}
					});
					opener += ">";
					
					for (let j = 0; j < len; j++) {
						font.forEach((key) => {
							if (attr[key] == subAttrs[j][key]) {
								subAttrs[j][key] = null;
							}
						});
					}
					break;
				}
			}
			
			text += opener + Smi.fromAttrs(subAttrs, fontSize, false, forConvert) + closer;
			
		} else {
			// 태그 모두 상위에서 처리하고 텍스트만 남음
			text += attr.text.replaceAll("&", "&amp;")
			                 .replaceAll("<", "&lt;")
			                 .replaceAll(">", "&gt;");
		}
		
		i = i + len - 1;
	}
	
	return text;
}

Smi.prototype.toSync = function() {
	return new SyncAttr(this.start, null, this.syncType, null, this.toAttrs(), this);
}
Smi.prototype.fromSync = function(sync) {
	this.start = sync.start;
	this.syncType = sync.startType;
	this.fromAttrs(sync.text);
	return this;
}

Smi.getLineWidth = (text) => {
	return Subtitle.Width.getWidth(Smi.toAttrs(text));
}

Smi.Color = Subtitle.Color;

// 정규화 기능 모듈화
Smi.normalizeFade = (attr) => {
	if (attr.fade != 0) {
		attr.fadeColor = new Color(attr.fade, ((attr.fc.length == 6) ? attr.fc : "ffffff"));
		attr.fade = 0;
		return 1;
	} else {
		return 0;
	}
}
Smi.setFadeColor = (attr, j, count) => {
	if (attr.fadeColor) {
		attr.fc = attr.fadeColor.get(1 + 2 * j, 2 * count);
	}
}
Smi.getConvertFadeColor = (attr, j, count) => {
	if (attr.fadeColor) {
		return attr.fadeColor.ass(1 + 2 * j, 2 * count);
	}
}
Smi.Normalizer = function(name, initChecker, check, run) {
	this.name = name;
	this.initChecker = initChecker;
	this.check = check;
	this.run = run;
}
Smi.normalizers = [];
Smi.normalizers.push(new Smi.Normalizer("shake"
	,	function(checker) { checker.shakeRange = null; }
	,	function(checker, attr, j) {
			if (attr.shake) {
				// 흔들기는 연속된 그룹으로 처리
				if (!checker.shakeRange) {
					checker.shakeRange = [j, j+1];
				} else if (checker.shakeRange[1] == j) {
					checker.shakeRange[1]++;
				}
			}
		}
	,	function(checker, org, smi, attrs, end, forConvert, withComment) {
			if (!checker.shakeRange) return null;
			const shakeRange = checker.shakeRange;
			const smis = [];
			
			// 흔들기는 한 싱크에 하나만 가능
			const shake = attrs[shakeRange[0]].shake;
			for (let j = shakeRange[0]; j < shakeRange[1]; j++) {
				attrs[j].shake = null;
				if (attrs[j].furigana) {
					attrs[j].furigana.shake = null;
				}
			}
			
			const start = smi.start;
			const count = Math.round((end - start) / shake.ms);
			
			if (forConvert) {
				// SMI용이 아닌 ASS 변환용 흔들기 효과
				if (checker.hasFade) {
					let countFades = 0;
					attrs.forEach((attr) => {
						if (attr.attrs) {
							attr.attrs.forEach((item) => {
								countFades += Smi.normalizeFade(item);
							});
							attr.furigana.forEach((item) => {
								countFades += Smi.normalizeFade(item);
							});
						} else {
							countFades += Smi.normalizeFade(attr);
						}
					});
					if (!countFades) {
						return [smi];
					}
				}
				
				let moveAttr = null;
				// ass 변환해야 할 경우, \move 태그 있으면 체크
				for (let j = 0; j < attrs.length; j++) {
					const ass = attrs[j].ass;
					if (!ass || ass.indexOf("{") < 0) continue;
					if (ass.indexOf("\\pos(") > 0) break; // \pos 태그 쓴 경우 필요 없음
					if (ass.indexOf("\\dpos(") > 0) break;
					
					let index = ass.indexOf("\\move(");
					if (index > 0) {
						const endIndex = ass.indexOf(")", index);
						if (endIndex > 0) {
							const values = ass.substring(index + 6, endIndex).split(",");
							if (values.length == 4
							 && isFinite(values[0])
							 && isFinite(values[1])
							 && isFinite(values[2])
							 && isFinite(values[3])) {
								moveAttr = {
										tag: "pos"
									,	attr: attrs[j]
									,	org: ass
									,	range: [index, endIndex + 1]
									,	x1: Number(values[0])
									,	y1: Number(values[1])
									,	x2: Number(values[2])
									,	y2: Number(values[3])
								};
								break;
							}
						}
					}
					
					index = ass.indexOf("\\dmove(");
					if (index > 0) {
						const endIndex = ass.indexOf(")", index);
						if (endIndex > 0) {
							const values = ass.substring(index + 7, endIndex).split(",");
							if (values.length == 4
									&& isFinite(values[0])
									&& isFinite(values[1])
									&& isFinite(values[2])
									&& isFinite(values[3])) {
								moveAttr = {
										tag: "dpos"
									,	attr: attrs[j]
									,	org: ass
									,	range: [index, endIndex + 1]
									,	x1: Number(values[0])
									,	y1: Number(values[1])
									,	x2: Number(values[2])
									,	y2: Number(values[3])
								};
								break;
							}
						}
					}
				}
				
				let startIndex = 0;
				let lastIndex = 0;
				let endIndex = 0;
				let shakeTag = "";
				const withFs = Subtitle.video.fs.length > 0;
				if (moveAttr && withFs) {
					startIndex = lastIndex = Subtitle.findSyncIndex(start);
					endIndex = Subtitle.findSyncIndex(end);
				}
				for (let j = 0; j < count; j++) {
					// 페이드 효과 추가 처리
					let attrText = null;
					attrs.forEach((attr) => {
						let fadeColor = null;
						if (attr.attrs) {
							attr.attrs.forEach((item) => {
								fadeColor = Smi.getConvertFadeColor(item, j, count);
							});
							attr.furigana.forEach((item) => {
								fadeColor = Smi.getConvertFadeColor(item, j, count);
							});
						} else {
							fadeColor = Smi.getConvertFadeColor(attr, j, count);
						}
						if (fadeColor) {
							if (fadeColor.length == 5) {
								// 투명도
								attr.oText = attr.text; // 작업 후 원래 text 복원해야 함
								attr.text = `{\\alpha${fadeColor}}` + attr.text + `{\\alpha}`;
							} else {
								// 색상
								attr.fc = fadeColor;
							}
						}
					});
					let sync = (start * (count - j) + end * (j)) / count;
					if (moveAttr) {
						// ass 변환해야 할 경우, \move 태그 있으면 각 싱크별 \pos 태그로 분할 적용
						// TODO: \t 태그에 대해서도 원칙적으론 해야 할 텐데...
						//       차라리 ass용 특수태그 만들어서 넘기는 게 나은가?
						if (withFs) {
							// 프레임 단위 추가 분할
							let syncIndex = Subtitle.findSyncIndex(sync);
							{	// 이전 싱크와 사이에 프레임 분할
								for (let k = lastIndex + 1; k < syncIndex; k++) {
									sync = Subtitle.video.fs[k];
									const x = Math.round((moveAttr.x1 * (endIndex - k) + moveAttr.x2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
									const y = Math.round((moveAttr.y1 * (endIndex - k) + moveAttr.y2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
									moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
									const text = shakeTag + Smi.fromAttrs(attrs, 0, true, true).replaceAll("\n", "<br>");
									smis.push(new Smi(sync, SyncType.inner, text));
								}
							}
							{	// 현재 싱크 흔들기 진행
								sync = Subtitle.video.fs[lastIndex = syncIndex];
								const x = Math.round((moveAttr.x1 * (endIndex - syncIndex) + moveAttr.x2 * (syncIndex - startIndex)) / (endIndex - startIndex) * 100) / 100;
								const y = Math.round((moveAttr.y1 * (endIndex - syncIndex) + moveAttr.y2 * (syncIndex - startIndex)) / (endIndex - startIndex) * 100) / 100;
								moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
								const text = (shakeTag = `<font ass="{\\shake(${shake.size},${j})}"></font>`) + Smi.fromAttrs(attrs, 0, true, true).replaceAll("\n", "<br>");
								smis.push(new Smi(sync, (j == 0 ? smi.syncType : SyncType.inner), text));
							}
							if (j == count - 1) {
								// 마지막 싱크면 나머지 프레임 분할 채우기
								for (let k = syncIndex + 1; k < endIndex; k++) {
									sync = Subtitle.video.fs[k];
									const x = Math.round((moveAttr.x1 * (endIndex - k) + moveAttr.x2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
									const y = Math.round((moveAttr.y1 * (endIndex - k) + moveAttr.y2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
									moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
									const text = shakeTag + Smi.fromAttrs(attrs, 0, true, true).replaceAll("\n", "<br>");
									smis.push(new Smi(sync, SyncType.inner, text));
								}
							}
						} else {
							// 프레임 정보 없으면 현재 \pos만 맞춰주고 넘어감
							const x = Math.round((moveAttr.x1 * (count - j) + moveAttr.x2 * j) / count * 100) / 100;
							const y = Math.round((moveAttr.y1 * (count - j) + moveAttr.y2 * j) / count * 100) / 100;
							moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
							const text = `<font ass="{\\shake(${shake.size},${j})}"></font>` + Smi.fromAttrs(attrs, 0, true, true).replaceAll("\n", "<br>");
							smis.push(new Smi(sync, (j == 0 ? smi.syncType : SyncType.inner), text));
						}
					} else {
						// \move 태그 없으면 추가 프레임 분할 필요 없음
						const text = `<font ass="{\\shake(${shake.size},${j})}"></font>` + Smi.fromAttrs(attrs, 0, true, true).replaceAll("\n", "<br>");
						smis.push(new Smi(sync, (j == 0 ? smi.syncType : SyncType.inner), text));
					}
					
					// 작업 후 원래 text 복원
					attrs.forEach((attr) => {
						if (attr.oText) {
							attr.text = attr.oText;
						}
					});
				}
				
			} else {
				// 줄 앞뒤에 {SL}, {SR}뿐만 아니라 Zero-Width-Space도 넣어줌
				// 팟플 SMI에선 문제없었는데, ASS 변환 기능을 만들려니 공백문자가 무시당함...
				attrs[shakeRange[0]  ].text = "​{SL}" + attrs[shakeRange[0]].text;
				attrs[shakeRange[1]-1].text = attrs[shakeRange[1]-1].text + "{SR}​";
				for (let j = shakeRange[0]; j < shakeRange[1]; j++) {
					if (attrs[j].text.indexOf("\n") >= 0) {
						attrs[j].text = attrs[j].text.replaceAll("\n", "{SR}​\n​{\SL}");
					}
				}
				
				let j = shakeRange[0] - 1;
				for (; j >= 0; j--) {
					const text = attrs[j].text;
					const brIndex = text.lastIndexOf("\n");
					if (brIndex >= 0) {
						attrs[j].text = text.substring(0, brIndex + 1) + "{ST}" + text.substring(brIndex + 1);
						break;
					}
				}
				if (j < 0) {
					attrs[0].text = "{ST}" + attrs[0].text;
				}
				for (j = shakeRange[1]; j < attrs.length; j++) {
					const text = attrs[j].text;
					const brIndex = text.indexOf("\n");
					if (brIndex >= 0) {
						attrs[j].text = text.substring(0, brIndex) + "{SB}" + text.substring(brIndex);
						break;
					}
				}
				if (j >= attrs.length) {
					attrs[attrs.length - 1].text = attrs[attrs.length - 1].text + "{SB}";
				}
				
				// 페이드 효과 추가 처리
				if (checker.hasFade) {
					let countFades = 0;
					attrs.forEach((attr) => {
						if (attr.attrs) {
							attr.attrs.forEach((item) => {
								countFades += Smi.normalizeFade(item);
							});
							attr.furigana.forEach((item) => {
								countFades += Smi.normalizeFade(item);
							});
						} else {
							countFades += Smi.normalizeFade(attr);
						}
					});
					if (!countFades) {
						return [smi];
					}
				}
				
				// 좌우로 흔들기
				// 플레이어에서 사이즈 미지원해도 좌우로는 흔들리도록
				let sSize = Math.round(3 * shake.size * 100) / 100;
				if (sSize < 1) sSize = 1;
				const LRmin = `<font size="${ sSize }"></font>`;
				const LRmid = `<font size="${ sSize }"> </font>`;
				const LRmax = `<font size="${ sSize }">  </font>`;
				
				// 상하로 흔들기
				// 플레이어에서 사이즈 미지원하면 상하로 흔들리지 않음
				// size 0은 리스크가 있으므로 +1
				sSize = shake.size;
				if (sSize < 1) sSize = 1;
				const TBmin = `<font size="${ 0 * shake.size + 1 }">　</font>`;
				const TBmid = `<font size="${ 1 * shake.size + 1 }">　</font>`;
				const TBmax = `<font size="${ 2 * shake.size + 1 }">　</font>`;
				
				for (let j = 0; j < count; j++) {
					/*
					 * ５０３
					 * ２※６
					 * ７４１
					 */
					const step = j % 8;
					
					// 페이드 효과 추가 처리
					attrs.forEach((attr) => {
						if (attr.attrs) {
							attr.attrs.forEach((item) => {
								Smi.setFadeColor(item, j, count);
							});
							attr.furigana.forEach((item) => {
								Smi.setFadeColor(item, j, count);
							});
						} else {
							Smi.setFadeColor(attr, j, count);
						}
					});
					let text = Smi.fromAttrs(attrs).replaceAll("\n", "<br>");
					
					// 좌우로 흔들기
					switch (step) {
						case 2:
						case 5:
						case 7:
							text = text.replaceAll("{SL}", LRmin).replaceAll("{SR}", LRmax);
							break;
						case 0:
						case 4:
							text = text.replaceAll("{SL}", LRmid).replaceAll("{SR}", LRmid);
							break;
						default:
							text = text.replaceAll("{SL}", LRmax).replaceAll("{SR}", LRmin);
					}
					
					// 상하로 흔들기
					switch (step) {
						case 0:
						case 3:
						case 5:
							text = text.replaceAll("{ST}", TBmin + "<br>").replaceAll("{SB}", "<br>" + TBmax);
							break;
						case 2:
						case 6:
							text = text.replaceAll("{ST}", TBmid + "<br>").replaceAll("{SB}", "<br>" + TBmid);
							break;
						default:
							text = text.replaceAll("{ST}", TBmax + "<br>").replaceAll("{SB}", "<br>" + TBmin);
					}
					
					smis.push(new Smi((start * (count - j) + end * (j)) / count, (j == 0 ? smi.syncType : SyncType.inner), text));
				}
				if (withComment) {
					smis[0].text = `<!-- End=${end}\n${ smi.text.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-") }\n-->\n` + smis[0].text;
				}
			}
			return smis;
		}
));
Smi.normalizers.push(new Smi.Normalizer("typing"
	,	function(checker) { checker.hasTyping = false; }
	,	function(checker, attr) {
			if (attr.typing) {
				checker.hasTyping = true;
			}
		}
	,	function(checker, org, smi, attrs, end, forConvert, withComment) {
			if (!checker.hasTyping) return null;
			
			// 타이핑은 한 싱크에 하나만 가능
			let attrIndex = -1;
			let attr = null;
			let isLastAttr = false;
			let tLength = 1;
			for (let j = 0; j < attrs.length; j++) {
				if (!attr) {
					// 타이핑 찾기 전
					if (attrs[j].typing != null) {
						attr = attrs[(attrIndex = j)];
						let remains = "";
						for (let k = j + 1; k < attrs.length; k++) {
							remains += attrs[k].text;
						}
						isLastAttr = (remains.length == 0) || (remains[0] == "\n");
						if (!isLastAttr) {
							let length = 0;
							for (let k = j + 1; k < attrs.length; k++) {
								if (attrs[k].attrs) {
									attrs[k].attrs.forEach((subAttr) => {
										length += subAttr.text.length;
									});
								} else {
									length += attrs[k].text.length;
								}
							}
							isLastAttr = (length == 0);
						}
					}
				} else {
					// 동일 타이핑 객체인 경우 연결
					if (attrs[j].typing == attr.typing) {
						tLength++;
					}
					// 타이핑 찾은 후 나머지에 대해 타이핑 제거
					attrs[j].typing = null;
				}
			}
			if (attr == null) {
				return [smi];
			}
			
			let moveAttr = null;
			if (forConvert) {
				// ass 변환해야 할 경우, \move 태그 있으면 체크
				for (let j = 0; j < attrs.length; j++) {
					const ass = attrs[j].ass;
					if (!ass || ass.indexOf("{") < 0) continue;
					if (ass.indexOf("\\pos(") > 0) break; // \pos 태그 쓴 경우 필요 없음
					
					let index = ass.indexOf("\\move(");
					if (index > 0) {
						const endIndex = ass.indexOf(")", index);
						if (endIndex > 0) {
							const values = ass.substring(index + 6, endIndex).split(",");
							if (values.length == 4
							 && isFinite(values[0])
							 && isFinite(values[1])
							 && isFinite(values[2])
							 && isFinite(values[3])) {
								moveAttr = {
										tag: "pos"
									,	attr: attrs[j]
									,	org: ass
									,	range: [index, endIndex + 1]
									,	x1: Number(values[0])
									,	y1: Number(values[1])
									,	x2: Number(values[2])
									,	y2: Number(values[3])
								};
								break;
							}
						}
					}
					
					index = ass.indexOf("\\dmove(");
					if (index > 0) {
						const endIndex = ass.indexOf(")", index);
						if (endIndex > 0) {
							const values = ass.substring(index + 7, endIndex).split(",");
							if (values.length == 4
									&& isFinite(values[0])
									&& isFinite(values[1])
									&& isFinite(values[2])
									&& isFinite(values[3])) {
								moveAttr = {
										tag: "dpos"
									,	attr: attrs[j]
									,	org: ass
									,	range: [index, endIndex + 1]
									,	x1: Number(values[0])
									,	y1: Number(values[1])
									,	x2: Number(values[2])
									,	y2: Number(values[3])
								};
								break;
							}
						}
					}
				}
			}
			
			// ass 변환해야 할 경우, 중간에 ass 속성 섞였으면 추가로 변환할 내역 체크
			let typingText = "";
			let typingAss = "";
			const assReplacer = [];
			for (let j = 0; j < tLength; j++) {
				const tAttr = attrs[attrIndex + j];
				typingText += tAttr.text;
				typingAss += tAttr.ass ?? tAttr.text;
				assReplacer.push({ text: typingText, ass: typingAss });
			}
			assReplacer.sort((a, b) => {
				return b.text.length - a.text.length;
			});
			
			const types = Typing.toType(typingText, attr.typing.mode, attr.typing.cursor);
			const widths = [];
			{	const typingLines = typingText.split("\n");
				typingLines.forEach((typingLine) => {
					widths.push(Smi.getLineWidth(typingLine));
				});
			}
			
			const start = smi.start;
			const typeCount = types.length - attr.typing.end - attr.typing.start;
			
			if (typeCount < 1) {
				return [smi];
			}
			
			const typeStart = attr.typing.start;
			const cursor = attr.typing.cursor;
			attr.typing = null;
			
			// 페이드 효과 추가 처리
			if (checker.hasFade) {
				let countFades = 0;
				attrs.forEach((attr) => {
					if (attr.attrs) {
						attr.attrs.forEach((item) => {
							countFades += Smi.normalizeFade(item);
						});
						attr.furigana.forEach((item) => {
							countFades += Smi.normalizeFade(item);
						});
					} else {
						countFades += Smi.normalizeFade(attr);
					}
				});
				if (!countFades) {
					return [smi];
				}
			}
			
			// 10ms 미만 간격이면 팟플레이어에서 겹쳐서 나오므로 적절히 건너뛰기
			let count = Math.min(typeCount, Math.floor((end - start) / 10));
			if (Subtitle.video.fs.length) {
				// 프레임 정보 있으면 프레임 개수 카운트
				count = Subtitle.findSyncIndex(end) - Subtitle.findSyncIndex(start);
			}
			
			let startIndex = 0;
			let lastIndex = 0;
			let endIndex = 0;
			let lastAttrs = null;
			const withFs = Subtitle.video.fs.length > 0;
			if (moveAttr && withFs) {
				startIndex = lastIndex = Subtitle.findSyncIndex(start);
				endIndex = Subtitle.findSyncIndex(end);
			}
			
			const smis = [];
			let lastTypeIndex = -1;
			for (let j = 0; j < count; j++) {
				let sync = Subtitle.video.fs.length
					?  Subtitle.video.fs[Subtitle.findSyncIndex(start) + j] // 프레임 싱크 있으면 가져오기
					: ((start * (count - j) + end * (j)) / count) // 프레임 싱크 없으면 중간 싱크 계산
					;
				const ratio = Subtitle.video.fs.length
					? ((sync - start) / (end - start)) // 프레임 싱크 있으면 VFR일 경우를 고려하여 진행률 재계산
					: (j / count)
					;
				const typeIndex = Math.floor(typeCount * ratio);
				if (!checker.hasFade && (typeIndex <= lastTypeIndex)) continue;
				lastTypeIndex = typeIndex;
				
				const type = types[typeStart + typeIndex];
				const textLines = type.split("\n");
				let text = textLines.join("<br>");
				{
					const attrTextLines = [];
					if (forConvert) {
						// ASS 변환 시엔 투명 글자로 공간 차지
						if (cursor == Typing.Cursor.visible) {
							Subtitle._tmp.innerHTML = type; // 커서 있으면 <u> 제거해야 함
							const margin = type.endsWith("<U> </U>") ? typingText.substring(Subtitle._tmp.innerText.length - 1) : (" " +  typingText.substring(Subtitle._tmp.innerText.length));
							attrTextLines.push(`{\\alpha&HFF&}${margin}{\\alpha}`);
						} else {
							attrTextLines.push(`{\\alpha&HFF&}${typingText.substring(type.length)}{\\alpha}`);
						}
						attr.text = attrTextLines.join("\n");
					} else {
						for (let k = 0; k < widths.length; k++) {
							if (k < textLines.length - 1) {
								// 건너뛰기
							} else if (k == textLines.length - 1) {
								attrTextLines.push(Subtitle.Width.getAppendToTarget(Smi.getLineWidth(textLines[k]), widths[k]));
							} else {
								attrTextLines.push(Subtitle.Width.getAppendToTarget(0, widths[k]));
							}
						}
						attr.text = attrTextLines.join("\n")
								.replaceAll("　\n", "　​\n")
								.replaceAll(" \n" , " ​\n" )
								.replaceAll("\n " , "\n​ " )
								.replaceAll("\n　", "\n​　");
						if (isLastAttr && (attr.text.endsWith(" ") || attr.text.endsWith("　"))) {
							attr.text += "​";
						}
					}
					if (forConvert) {
						// ass 변환해야 할 경우, 중간에 ass 속성 섞인 것 변환
						text = type;
						for (let k = 0; k < assReplacer.length; k++) {
							const replacer = assReplacer[k];
							if (type.startsWith(replacer.text)) {
								text = replacer.ass + type.substring(replacer.text.length);
								break;
							}
						}
						text = text.replaceAll("\n", "\\N");
					}
				}
				const newAttrs = new Smi(null, null, text).toAttrs(false);
				for (let k = 0; k < newAttrs.length; k++) {
					newAttrs[k].b = attr.b;
					newAttrs[k].i = attr.i;
					newAttrs[k].s = attr.s;
					newAttrs[k].fc = attr.fc;
					newAttrs[k].fn = attr.fn;
					newAttrs[k].fs = attr.fs;
				}
				
				// 페이드 효과 추가 처리
				attrs.forEach((attr) => {
					if (attr.attrs) {
						attr.attrs.forEach((item) => {
							Smi.setFadeColor(item, j, count);
						});
						attr.furigana.forEach((item) => {
							Smi.setFadeColor(item, j, count);
						});
					} else {
						Smi.setFadeColor(attr, j, count);
					}
				});
				
				if (forConvert && moveAttr) {
					// ass 변환해야 할 경우, \move 태그 있으면 각 싱크별 \pos 태그로 분할 적용
					if (withFs) {
						// 프레임 단위 추가 분할
						let syncIndex = Subtitle.findSyncIndex(sync);
						{	// 이전 싱크와 사이에 프레임 분할
							for (let k = lastIndex + 1; k < syncIndex; k++) {
								sync = Subtitle.video.fs[k];
								const x = Math.round((moveAttr.x1 * (endIndex - k) + moveAttr.x2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
								const y = Math.round((moveAttr.y1 * (endIndex - k) + moveAttr.y2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
								moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
								
								const newSmi = new Smi(sync, SyncType.inner).fromAttrs(lastAttrs, forConvert);
								newSmi.text = newSmi.text.replaceAll("​", "{}");
								smis.push(newSmi);
							}
						}
						{	// 현재 싱크 타이핑 진행
							sync = Subtitle.video.fs[lastIndex = syncIndex];
							const x = Math.round((moveAttr.x1 * (endIndex - syncIndex) + moveAttr.x2 * (syncIndex - startIndex)) / (endIndex - startIndex) * 100) / 100;
							const y = Math.round((moveAttr.y1 * (endIndex - syncIndex) + moveAttr.y2 * (syncIndex - startIndex)) / (endIndex - startIndex) * 100) / 100;
							moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
							
							const tAttrs = attrs.slice(0, attrIndex);
							tAttrs.push(...newAttrs);
							tAttrs.push(attr);
							tAttrs.push(...attrs.slice(attrIndex + tLength));
							
							const newSmi = new Smi(sync, (j == 0 ? smi.syncType : SyncType.inner)).fromAttrs(lastAttrs = tAttrs, forConvert);
							newSmi.text = newSmi.text.replaceAll("​", "{}");
							smis.push(newSmi);
						}
						if (j == count - 1) {
							// 마지막 싱크면 나머지 프레임 분할 채우기
							for (let k = syncIndex + 1; k < endIndex; k++) {
								sync = Subtitle.video.fs[k];
								const x = Math.round((moveAttr.x1 * (endIndex - k) + moveAttr.x2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
								const y = Math.round((moveAttr.y1 * (endIndex - k) + moveAttr.y2 * (k - startIndex)) / (endIndex - startIndex) * 100) / 100;
								moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
								
								const newSmi = new Smi(sync, SyncType.inner).fromAttrs(lastAttrs, forConvert);
								newSmi.text = newSmi.text.replaceAll("​", "{}");
								smis.push(newSmi);
							}
						}
					} else {
						// 프레임 정보 없으면 현재 \pos만 맞춰주고 넘어감
						const x = Math.round((moveAttr.x1 * (count - j) + moveAttr.x2 * j) / count * 100) / 100;
						const y = Math.round((moveAttr.y1 * (count - j) + moveAttr.y2 * j) / count * 100) / 100;
						moveAttr.attr.ass = moveAttr.org.substring(0, moveAttr.range[0]) + `\\${moveAttr.tag}(${x},${y})` + moveAttr.org.substring(moveAttr.range[1]);
						
						const tAttrs = attrs.slice(0, attrIndex);
						tAttrs.push(...newAttrs);
						tAttrs.push(attr);
						tAttrs.push(...attrs.slice(attrIndex + tLength));
						
						const newSmi = new Smi(sync, (j == 0 ? smi.syncType : SyncType.inner)).fromAttrs(tAttrs, forConvert);
						newSmi.text = newSmi.text.replaceAll("​", "{}");
						smis.push(newSmi);
					}
				} else {
					const tAttrs = attrs.slice(0, attrIndex);
					tAttrs.push(...newAttrs);
					tAttrs.push(attr);
					tAttrs.push(...attrs.slice(attrIndex + tLength));
					
					const newSmi = new Smi(sync, (j == 0 ? smi.syncType : SyncType.inner)).fromAttrs(tAttrs, forConvert);
					if (forConvert) {
						newSmi.text = newSmi.text.replaceAll("​", "{}");
					}
					smis.push(newSmi);
				}
				if (j == 0) {
					// 첫 항목에만 주석 남기고 나머지는 제거
					for (let k = 0; k < attrs.length; k++) {
						if (attrs[k].comment) {
							attrs[k].comment = null;
						}
					}
				}
			}
			
			if (withComment) {
				smis[0].text = `<!-- End=${end}\n${ smi.text.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-") }\n-->\n` + smis[0].text;
			}
			
			return smis;
		}
));
Smi.normalizers.push(new Smi.Normalizer("fade"
	,	function(checker) { checker.hasFade = false; }
	,	function(checker, attr) {
			if (attr.fade != 0 && attr.text) {
				checker.hasFade = true;
			}
		}
	,	function(checker, org, smi, attrs, end, forConvert, withComment) {
			if (!checker.hasFade) return null;
			
			if (forConvert) {
				return [smi];
			}
			
			const start = smi.start;
			
			let countFades = 0;
			attrs.forEach((attr) => {
				if (attr.attrs) {
					attr.attrs.forEach((item) => {
						countFades += Smi.normalizeFade(item);
					});
					attr.furigana.forEach((item) => {
						countFades += Smi.normalizeFade(item);
					});
				} else {
					countFades += Smi.normalizeFade(attr);
				}
			});
			if (!countFades) {
				return [smi];
			}
			
			const length = end - start;
			let startIndex = -1;
			const count = Subtitle.video.fs.length
				? (Subtitle.findSyncIndex(end) - (startIndex = Subtitle.findSyncIndex(start))) // 실제 프레임 개수
				: Math.round(length * 24 / 1001) // 프레임 싱크 없으면 23.976fps로 가정
				;
			
			const smis = [];
			for (let j = 0; j < count; j++) {
				const sync = Subtitle.video.fs.length
					? Subtitle.video.fs[startIndex + j] // 프레임 싱크 가져오기
					: (start + (length * j / count)) // 프레임 싱크 없을 땐 진행률에 따라 계산
					;
				const pass = (sync - start) / length * count;
				
				attrs.forEach((attr) => {
					if (attr.attrs) {
						attr.attrs.forEach((item) => {
							Smi.setFadeColor(item, pass, count);
						});
						attr.furigana.forEach((item) => {
							Smi.setFadeColor(item, pass, count);
						});
					} else {
						Smi.setFadeColor(attr, pass, count);
					}
				});
				if (j == 0) {
					smis.push(new Smi(start, smi.syncType).fromAttrs(attrs));
				} else {
					smis.push(new Smi(sync, SyncType.inner).fromAttrs(attrs));
				}
			}
			
			if (withComment) {
				if (smis.length) {
					smis[0].text = `<!-- End=${end}\n${ smi.text.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-") }\n-->\n` + smis[0].text;
				} else {
					// 싱크 길이가 1프레임 미만이면 변환결과가 없을 수도 있음
				}
			}
			
			return smis;
		}
));
Smi.normalizers.push(new Smi.Normalizer("flow"
	,	function(checker) { checker.hasFlow = false; }
	,	function(checker, attr) {
			if (attr.flow) {
				checker.hasFlow = true;
			}
		}
	,	function(checker, org, smi, attrs, end, forConvert, withComment) {
			if (!checker.hasFlow) return null;
			
			if (forConvert) {
				return [smi];
			}
			
			org.hasFlow = true;
			return [];
		}
));

// 여기선 forConvert를 앞으로 가져옴
Smi.prototype.normalize = function(end, forConvert=false, withComment=false) {
	let smi = this;
	let smiText = this.text;
	let attrs = this.toAttrs();
	
	// 그라데이션 먼저 글자 단위 분해
	let hasGradation = false;
	{
		function checkGradation(attr) {
			const gAttrs = [];
			
			const gc = (attr.fc.length == 15)
				&& (attr.fc[0] == '#')
				&& (attr.fc[7] == '~')
				&& (attr.fc[8] == '#');
			const gf = (attr.fade.length == 15)
				&& (attr.fade[0] == '#')
				&& (attr.fade[7] == '~')
				&& (attr.fade[8] == '#');
			
			if (gc || gf) {
				hasGradation = true;
				
				const cFrom = gc ? attr.fc.substring(0,  7) : (attr.fc ? attr.fc : "#ffffff");
				const cTo   = gc ? attr.fc.substring(8, 15) : (attr.fc ? attr.fc : "#ffffff");
				const color = new Color(cTo, cFrom);
				
				let last = null;
				for (let k = 0; k < attr.text.length; k++) {
					const c = attr.text[k];
					switch (c) {
						case ' ':
						case '　': {
							// 공백문자엔 색상태그 새로 만들 필요 없음
							if (last) {
								last.text += c;
							} else {
								const gAttr = last = new Attr(attr);
								gAttr.text = c;
								gAttrs.push(gAttr);
							}
							break;
						}
						default: {
							const gAttr = last = new Attr(attr);
							gAttr.fc = color.get(k, attr.text.length - 1);
							gAttr.text = c;
							gAttrs.push(gAttr);
						}
					}
				}
				if (gf) {
					const fFrom = attr.fade.substring(0,  7);
					const fTo   = attr.fade.substring(8, 15);
					const fColor = new Color(fTo, fFrom);
					for (let k = 0; k < gAttrs.length; k++) {
						gAttrs[k].fade = fColor.smi(k + 0.5, gAttrs.length);
					}
				}
			} else {
				gAttrs.push(attr);
			}
			
			return gAttrs;
		}
		
		const newAttrs = [];
		attrs.forEach((attr) => {
			if (attr.attrs) {
				const gAttr = { attrs: [], furigana: [] };
				
				attr.attrs.forEach((item) => {
					const gAttrs = checkGradation(item);
					gAttr.attrs.push(...gAttrs);
				});
				attr.furigana.forEach((item) => {
					const gAttrs = checkGradation(item);
					gAttr.furigana.push(...gAttrs);
				});
				newAttrs.push(gAttr);
				
			} else {
				const gAttrs = checkGradation(attr);
				newAttrs.push(...gAttrs);
			}
		});
		attrs = newAttrs;
	}
	if (hasGradation) {
		// this를 훼손하면 안 됨
		smi = new Smi(smi.start, smi.type);
		smi.fromAttrs(attrs, forConvert);
	}
	if (end < 0) {
		// 종료태그 없는 경우, 그라데이션만 동작
		if (hasGradation && withComment) {
			smi.text = `<!-- End=35999999\n${ smiText.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-") }\n-->\n` + smi.text;
		}
		return [smi];
	}
	
	const checker = {};
	Smi.normalizers.forEach((normalizer) => {
		normalizer.initChecker(checker);
	});
	attrs.forEach((attr, j) => {
		if (attr.attrs) {
			return;
		}
		Smi.normalizers.forEach((normalizer) => {
			normalizer.check(checker, attr, j);
		});
	});
	let smis = null;
	for (let i = 0; i < Smi.normalizers.length; i++) {
		if (smis = Smi.normalizers[i].run(checker, this, smi, attrs, end, forConvert, withComment)) {
			break;
		}
	}
	if (smis == null) {
		if (hasGradation) {
			this.origin = smiText;
			this.text = smi.text;
			// 주석 추가
			if (withComment) {
				this.text = `<!-- End=${end}\n${ smiText.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-") }\n-->\n` + this.text;
			}
		}
		smis = [this];
	}
	return smis;
}
// 여기선 forConvert를 뒤로 뺌
Smi.normalize = (smis, withComment=false, forConvert=false) => {
	const origin = new SmiFile();
	origin.body = smis;
	origin.fromText(origin.toText());
	const result = {
			origin: origin.body
		,	result: smis
		,	logs: []
	};
	let added = 0;
	
	// 중간 싱크 재계산
	let startIndex = -1;
	for (let i = 1; i < smis.length; i++) {
		if (smis[i].syncType == SyncType.inner) {
			if (startIndex < 0) {
				startIndex = i - 1;
			}
		} else {
			if (startIndex >= 0) {
				const endIndex = i;
				const startSync = smis[startIndex].start;
				const endSync   = smis[endIndex  ].start;
				const count = endIndex - startIndex;
				
				for (let j = 1; j < count; j++) {
					smis[startIndex + j].start = Math.round(((count - j) * startSync + j * endSync) / count);
				}
				startIndex = -1;
			}
		}
	}
	
	for (let i = 0; i < smis.length - 1; i++) {
		const start = smis[i].start;
		const end = smis[i + 1].start;
		const nSmis = smis[i].normalize(end, forConvert, withComment);
		
		if (nSmis.length > 1) {
			const nextSmis = smis.slice(i + 1);
			smis.length = i;
			smis.push(...nSmis);
			smis.push(...nextSmis);
			
			// TODO: 다시 보니 combine 작업 있으면 logs 날리나...?
			// 이거 없어도 주석 처리는 해버리는 것 같은데...?
			result.logs.push({
				from: [i - added, i - added + 1]
			,	to  : [i, i + nSmis.length]
			,	start: start
			,	end: end
			});
			const add = nSmis.length - 1;
			i += add;
			added += add;
			
		} else if (nSmis.length == 1) {
			smis[i] = nSmis[0];
		}
	}
	if (smis.length) {
		// 마지막 하나도 색상 그라데이션은 계산해야 함
		smis[smis.length - 1] = smis[smis.length - 1].normalize(-1, forConvert, withComment)[0];
	}
	
	// 흐르는 자막 처리 - Smi 객체 하나가 아닌 여러 개 기반으로 돌려야 함
	for (let i = smis.length - 1; i >= 0; i--) {
		const smi = smis[i];
		if (smi.hasFlow) {
			const start = smi.start;
			const attrs = smi.toAttrs();
			
			let afterFlows = smis.slice(i + 1);
			
			// 흐르는 자막 효과는 다른 내용물을 무시함
			// 아래쪽에 있는 걸 먼저 생성하고, 위에 있는 걸 배경으로 깔아줌
			for (let j = attrs.length - 1; j >= 0; j--) {
				const attr = attrs[j];
				if (!attr.flow) continue;
				if (i + attr.flow.span >= result.result.length) continue;
				
				// 흐르는 효과 생성 전인 result.result를 기반으로 함
				const end = result.result[i + attr.flow.span].start;
				const length = end - start;
				
				let zwsp = new Attr(null, "​");
				let left   = new Attr();     // 왼쪽 여백
				let center = new Attr(attr); // 보이는 범위
				let right  = new Attr();     // 오른쪽 여백
				center.flow = null;
				
				// 전체 공백으로 초기화
				for (let i = 0; i < attr.flow.width; i++) {
					left.text += " ";
				}
				const targetWidth = left.getWidth();
				const space = targetWidth / attr.flow.width;
				const half = space / 2;
				
				let flows = [];
				let c = 0;
				while (left.text.length && (c < attr.text.length)) {
					left.text = left.text.substring(1);
					center.text += attr.text[c];
					let width = Attr.getSumWidth([left, center]);
					if (width < targetWidth + half) {
						// 보이는 글자 추가
						c++;
						right.text = "";
						// 추가된 글자의 크기에 따라 공백 추가
						while (width < targetWidth - half) {
							right.text += " ";
							width = Attr.getSumWidth([left, center, right]);
						}
						
					} else {
						// 글자 추가하지 않고 이동
						center.text = center.text.substring(0, c);
						right.text += " ";
					}
					if (center.text.length) {
						flows.push([left.text, center.text, right.text]);
					}
				}
				// 내용물이 짧아서 여전히 왼쪽 여백이 남았을 때
				while (left.text.length) {
					left.text = left.text.substring(1);
					right.text += " ";
					flows.push([left.text, center.text, right.text]);
				}
				// 내용물이 길어서 내용물이 한 번에 안 보일 때
				while (c < attr.text.length) {
					if (left.text.length) {
						// 왼쪽 여백 있으면 한 칸 이동
						left.text = left.text.substring(1);
					} else {
						// 왼쪽 여백 없으면 한 글자 삭제
						center.text = center.text.substring(1);
						if (!center.text.length) break;
						let width = Attr.getSumWidth([center, right]);
						// 빠진 글자의 크기에 따라 공백 추가
						while (width < targetWidth - half) {
							left.text += " ";
							width = Attr.getSumWidth([left, center, right]);
						}
						// 재계산 결과에서 한 칸 이동
						left.text = left.text.substring(1);
					}
					
					// 오른쪽에 글자 추가 시도
					center.text += attr.text[c];
					let width = Attr.getSumWidth([left, center]);
					if (width < targetWidth + half) {
						// 보이는 글자 추가
						c++;
						right.text = "";
						// 추가된 글자의 크기에 따라 공백 추가
						while (width < targetWidth - half) {
							right.text += " ";
							width = Attr.getSumWidth([left, center, right]);
						}
						
					} else {
						// 글자 추가하지 않고 이동
						right.text += " ";
						center.text = center.text.substring(0, center.text.length - 1);
					}
					
					flows.push([left.text, center.text, right.text]);
				}
				// 남은 내용물 끝까지 이동
				while (center.text.length) {
					if (left.text.length) {
						left.text = left.text.substring(1);
						right.text += " ";
						flows.push([left.text, center.text, right.text]);
					} else {
						center.text = center.text.substring(1);
						if (!center.text.length) break;
						right.text += " ";
						let width = Attr.getSumWidth([center, right]);
						// 빠진 글자의 크기에 따라 공백 추가
						while (width < targetWidth - half) {
							left.text += " ";
							width = Attr.getSumWidth([left, center, right]);
						}
						flows.push([left.text, center.text, right.text]);
					}
				}
				const flowCount = flows.length - attr.flow.to - attr.flow.from;
				
				const count = Subtitle.video.fs.length
					? (Subtitle.findSyncIndex(end) - Subtitle.findSyncIndex(start)) // 실제 프레임 개수
					: Math.round(length * 24 / 1001) // 프레임 싱크 없으면 23.976fps로 가정
					;
				
				const tAttr = new Attr(attr);
				tAttr.flow = null;
				const flowSmis = [];
				let lastFlowIndex = -1;
				for (let j = 0; j < count; j++) {
					const sync = Subtitle.video.fs.length
						?  Subtitle.video.fs[Subtitle.findSyncIndex(start) + j] // 프레임 싱크 있으면 가져오기
						: ((start * (count - j) + end * (j)) / count) // 프레임 싱크 없으면 중간 싱크 계산
						;
					const ratio = Subtitle.video.fs.length
						? ((sync - start) / (end - start)) // 프레임 싱크 있으면 VFR일 경우를 고려하여 진행률 재계산
						: (j / count)
						;
					const flowIndex = Math.floor(flowCount * ratio);
					if (flowIndex <= lastFlowIndex) continue;
					lastFlowIndex = flowIndex;
					
					const flow = flows[attr.flow.from + flowIndex];
					tAttr.text = flow[1];
					const tSmi = new Smi(sync, SyncType.inner, "​" + flow[0] + Smi.fromAttrs([tAttr]) + flow[2] + "​");
					flowSmis.push(tSmi);
				}
				flowSmis[0].syncType = smi.syncType;
				let afterComment = null;
				
				if (attr.flow.span > 1) {
					// span 있으면 완성된 뒤쪽 내용과 겹치는 결 확인 후 배경으로 깔림
					let combined = [];
					let time = afterFlows[0].start;
					let fi = 0;
					let ai = 0;
					// 겹치지 않는 범위
					for (; fi < flowSmis.length; fi++) {
						if (flowSmis[fi].start < time) {
							if (Smi.flowForced) { // MX 플레이어 등에선 연속 공백문자 무시당하므로 zwsp 끼워줌
								flowSmis[fi].text = flowSmis[fi].text.replaceAll("  ", " ​ ").replaceAll("  ", " ​ ");
							}
							combined.push(flowSmis[fi]);
						} else {
							if (flowSmis[fi].start > time) {
								// 겹치는 범위로 넘어갔으면 결합 필요
								fi--;
							}
							break;
						}
					}
					// 겹치는 범위
					for (; fi < flowSmis.length; fi++) {
						const limit = (fi + 1 < flowSmis.length) ? flowSmis[fi + 1].start : end;
						let backAttrs = Smi.toAttrs(flowSmis[fi].text.replaceAll("​", ""));
						do {
							if (afterFlows[ai].isEmpty()) {
								if (Smi.flowForced) {
									flowSmis[fi].text = flowSmis[fi].text.replaceAll("  ", " ​ ").replaceAll("  ", " ​ ");
								}
								combined.push(flowSmis[fi]);
							} else {
								let backWidth = Attr.getSumWidth(backAttrs);
								let frontAttrs = Smi.toAttrs(afterFlows[ai].text.replaceAll("​", ""));
								let frontWidth = Attr.getSumWidth(frontAttrs);
								
								left.text = right.text = "";
								if (backWidth < frontWidth - space) {
									// 왼쪽 여백 left 객체로 꺼내기
									do {
										let cleared = false;
										let backLeft = backAttrs[0];
										if (backLeft.text) {
											while (backLeft.text.startsWith(' ') || backLeft.text.startsWith('　')) {
												left.text += backLeft.text[0];
												backLeft.text = backLeft.text.substring(1);
												if (backLeft.text.length == 0) {
													cleared = true;
													break;
												}
											}
										} else {
											cleared = true;
										}
										if (cleared) {
											backAttrs = backAttrs.slice(1);
										} else {
											break;
										}
									} while (backAttrs.length);
									
									// 오른쪽 여백 right 객체로 꺼내기
									do {
										let cleared = false;
										let backRight = backAttrs[backAttrs.length - 1];
										if (backRight.text) {
											while (backRight.text.endsWith(' ') || backRight.text.endsWith('　')) {
												right.text += backRight.text[backRight.text.length - 1];
												backRight.text = backRight.text.substring(0, backRight.text.length - 1);
												if (backRight.text.length == 0) {
													cleared = true;
													break;
												}
											}
										} else {
											cleared = true;
										}
										if (cleared) {
											backAttrs.length--;
										} else {
											break;
										}
									} while (backAttrs.length);
									
									backAttrs = [left].concat(backAttrs).concat([right]);
									while (backWidth < frontWidth - space) {
										left.text += " ";
										right.text += " ";
										backWidth = Attr.getSumWidth(backAttrs);
									}
									left = new Attr();
									right = new Attr();
								}
								
								// 왼쪽 여백 left 객체로 꺼내기
								do {
									let cleared = false;
									let frontLeft = frontAttrs[0];
									if (frontLeft.text) {
										while (frontLeft.text.startsWith(' ') || frontLeft.text.startsWith('　')) {
											left.text += frontLeft.text[0];
											frontLeft.text = frontLeft.text.substring(1);
											if (frontLeft.text.length == 0) {
												cleared = true;
												break;
											}
										}
									} else {
										cleared = true;
									}
									if (cleared) {
										frontAttrs = frontAttrs.slice(1);
									} else {
										break;
									}
								} while (frontAttrs.length);
								
								// 오른쪽 여백 right 객체로 꺼내기
								do {
									let cleared = false;
									let frontRight = frontAttrs[frontAttrs.length - 1];
									if (frontRight.text) {
										while (frontRight.text.endsWith(' ') || frontRight.text.endsWith('　')) {
											right.text += frontRight.text[frontRight.text.length - 1];
											frontRight.text = frontRight.text.substring(0, frontRight.text.length - 1);
											if (frontRight.text.length == 0) {
												cleared = true;
												break;
											}
										}
									} else {
										cleared = true;
									}
									if (cleared) {
										frontAttrs.length--;
									} else {
										break;
									}
								} while (frontAttrs.length);
								
								let displayAttrs = [left].concat(frontAttrs).concat([right]);
								while (frontWidth < backWidth - space) {
									left.text += " ";
									right.text += " ";
									frontWidth = Attr.getSumWidth(displayAttrs);
								}
								
								// 앞쪽에 보여야 하는 것 좌우 여백 원래 크기에 맞춰서
								// 뒤쪽에 보여야 하는 것 내용물 좌우에 채우기
								const leftWidth  = left .getWidth();
								const rightWidth = right.getWidth();
								const leftAttrs  = [];
								const rightAttrs = [];
								
								for (let j = 0; j < backAttrs.length; j++) {
									let filled = false;
									const ba = backAttrs[j];
									const lastLeft = new Attr(ba);
									leftAttrs.push(lastLeft);
									for (let k = 0; k < ba.text.length; k++) {
										lastLeft.text += ba.text[k];
										if (Attr.getSumWidth(leftAttrs) >= leftWidth + half) {
											if (Attr.getSumWidth(leftAttrs) > leftWidth + half) {
												// 과하게 들어간 경우 마지막 글자 빼고 다시 공백 적절히 채우기
												lastLeft.text = lastLeft.text.substring(0, lastLeft.text.length - 1);
												while (Attr.getSumWidth(leftAttrs) < leftWidth - half) {
													lastLeft.text += " ";
												}
											}
											filled = true;
											break;
										}
									}
									if (filled) {
										break;
									}
								}
								for (let j = backAttrs.length - 1; j >= 0; j--) {
									let filled = false;
									const ba = backAttrs[j];
									const lastRight = new Attr(ba);
									rightAttrs.push(lastRight);
									for (let k = ba.text.length - 1; k >= 0; k--) {
										lastRight.text = ba.text[k] + lastRight.text;
										if (Attr.getSumWidth(rightAttrs) >= rightWidth + half) {
											if (Attr.getSumWidth(rightAttrs) > rightWidth + half) {
												// 과하게 들어간 경우 마지막 글자 빼고 다시 공백 적절히 채우기
												lastRight.text = lastRight.text.substring(1);
												while (Attr.getSumWidth(leftAttrs) < leftWidth - half) {
													lastRight.text = " " + lastRight.text;
												}
											}
											filled = true;
											break;
										}
									}
									if (filled) {
										break;
									}
								}
								
								let cSmi = new Smi(Math.max(flowSmis[fi].start, afterFlows[ai].start), flowSmis[fi].syncType).fromAttrs(leftAttrs.concat(frontAttrs).concat(rightAttrs));
								if (Smi.flowForced) { // MX 플레이어 등에선 연속 공백문자 무시당하므로 zwsp 끼워줌
									cSmi.text = cSmi.text.replaceAll("  ", " ​ ").replaceAll("  ", " ​ ");
								}
								combined.push(cSmi);
							}
							
							if (afterFlows[ai+1].start < limit) {
								// 덮어 쓸 내용물 교체
								ai++;
							} else {
								if (afterFlows[ai+1].start == limit) {
									// 덮어 쓸 내용물 교체
									ai++;
								} else {
									// 덮어 쓸 내용물 유지
								}
								// 다음으로 진행
								break;
							}
							
						} while (true);
					}
					for (let j = 0; j < ai; j++) {
						// span 범위에 주석 있었으면 통합 처리 해줘야 함
						if (afterFlows[j].text.startsWith("<!-- End=")) {
							afterComment = [afterFlows[j].start, afterFlows[j].text.split("\n-->\n")[0].substring(9).replaceAll("​", "")];
							break;
						}
					}
					for (; ai < afterFlows.length; ai++) {
						combined.push(afterFlows[ai]);
					}
					afterFlows = combined;
					
				} else {
					// span 없었으면 일단 완성된 뒤쪽에 합류시킴
					if (Smi.flowForced) {
						flowSmis.forEach((flowSmi, fi) => {
							flowSmis[fi].text = flowSmis[fi].text.replaceAll("  ", " ​ ").replaceAll("  ", " ​ ");
						});
					}
					afterFlows = flowSmis.concat(afterFlows);
				}
				
				// 원형 주석 보존
				if (withComment) {
					let commentEnd = end;
					let comment = smi.text;
					result.result.slice(i+1, i+attr.flow.span).forEach((spanned) => {
						comment += "\n" + spanned.toText();
					});
					if (afterComment) {
						// span 범위에 주석 있었을 경우 통합
						commentEnd = Number(afterComment[1].split("\n")[0]);
						if (commentEnd <= end) {
							// 내포된 경우엔 통합 필요 없음
							commentEnd = end
						} else {
							const commentOrig = new SmiFile(comment);
							const afterCommentOrig = new SmiFile(afterComment[1]);
							for (let j = 0; j < commentOrig.body.length; j++) {
								if (commentOrig.body[j].start >= afterCommentOrig.body[0].start) {
									// 주석 겹치는 범위가 있으면 제거
									commentOrig.body.length = j;
									break;
								}
							}
							commentOrig.body = commentOrig.body.concat(afterCommentOrig.body);
							comment = commentOrig.toText();
						}
					}
					flowSmis[0].text = `<!-- End=${commentEnd}\n${comment.replaceAll("<", "<​").replaceAll(">", "​>").replaceAll("--", "-​-")}\n-->\n` + flowSmis[0].text;
				}
			}
			
			smis = smis.slice(0, i).concat(afterFlows);
		}
	}
	result.result = smis;
	
	return result;
}
Smi.fillEmptySync = (smis) => {
	for (let i = 0; i < smis.length - 1; i++) {
		const smi = smis[i];
		
		const lines = smi.text.replaceAll("\r\n", "\n").split('\n');
		if (lines.length < 2) {
			// 한 줄이면 필요 없음
			continue;
		}
		
		const start = smi.start;
		const end = smis[i + 1].start;
		const length = lines.length;
		
		smi.text = lines[0];
		for (let j = 1; j < length; j++) {
			smis.splice(i + j, 0, new Smi((start * (length - j) + end * j) / length, SyncType.inner, lines[j]));
		}
	}
}
window.SmiFile = Subtitle.SmiFile = function(text) {
	this.header = ""; // 세부적으로 나누려다가 주석도 있고 해서 일단 패스
	this.footer = "";
	this.body = [];
	if (text) {
		this.fromText(this.text = text);
	}
}
SmiFile.prototype.toText = function(jmk=0) {
	return this.text
	   = ( this.header.replaceAll("\r\n", "\n")
	     + Smi.smisToText(this.body, jmk)
	     + this.footer.replaceAll("\r\n", "\n")
	     ).trim();
}
Smi.getSyncType = function(syncLine) {
	switch (syncLine[syncLine.length - 2]) {
		case ' ':
			if (syncLine[syncLine.length - 3] == ' ') {
				return SyncType.split;
			} else {
				return SyncType.frame;
			}
			break;
		case '\t':
			return SyncType.inner;
			break;
	}
	return SyncType.normal;
}
SmiFile.prototype.fromText = function(text) {
	text = (this.text = text).replaceAll("\r\n", "\n");
	this.header = "";
	this.footer = "";
	this.body = [];
	
	let index = 0;
	let pos = 0;
	let last = null;
	
	// jmk 싱크 간략화 버전 복원
	{
		let isSimplified = false;
		const lines = text.split("\n");
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			if (line.startsWith("​") && line.length > 1 && (line[1] >= '0' && line[1] <= '9')) {
				let sync = line.substring(1);
				let type = "";
				if (sync.endsWith(" ") || sync.endsWith("\t")) {
					type = sync[sync.length - 1];
					sync = sync.substring(0, sync.length - 1);
				}
				if (isFinite(sync)) {
					lines[i] = `<Sync Start=${sync}${ type }>`;
					isSimplified = true;
				}
			}
		}
		if (isSimplified) {
			text = lines.join("\n");
		}
	}
	
	while ((pos = text.indexOf('<', index)) >= 0) {
		if (text.length > pos + 6 && text.substring(pos, pos + 6).toUpperCase() == ("<SYNC ")) {
			if (last == null) {
				this.header = text.substring(0, pos);
			} else {
				last.text += text.substring(index, pos);
			}
			
			let start = 0;
			index = text.indexOf('>', pos + 6) + 1;
			if (index == 0) {
				index = text.length;
				break;
			}
			const attrs = text.substring(pos + 6, index - 1).toLowerCase().split(' ');
			for (let i = 0; i < attrs.length; i++) {
				const attr = attrs[i];
				if (attr.substring(0, 6) == ("start=")) {
					start = Number(attr.substring(6));
					break;
				}
			}
			
			this.body.push(last = new Smi(start));
			
			// <P> 태그 없는 경우 <Sync> 태그에서 싱크 유형 구분
			last.syncType = Smi.getSyncType(text.substring(pos, index));
			
		} else if (text.length > pos + 4 && text.substring(pos, pos + 3).toUpperCase() == ("<P ")) {
			const endOfTag = text.indexOf('>', pos + 3) + 1;
			if (last == null) {
				this.header = text.substring(0, pos);
			} else {
				// last.text가 있음 -> <P> 태그가 <SYNC> 태그 바로 뒤에 붙은 게 아님 - 별도 텍스트로 삽입
				last.text += text.substring(index, last.text ? endOfTag : pos);
			}
			index = endOfTag;
			if (index == 0) {
				index = text.length;
				break;
			}
			last.syncType = Smi.getSyncType(text.substring(pos, index));
			
		} else if (text.length > pos + 6 && text.substring(pos, pos + 7).toUpperCase() == ("</BODY>")) {
			if (last == null) {
				this.header = text.substring(0, pos);
				last = { text: "" }; // 아래에서 헤더에 중복으로 추가되지 않도록 함
			} else {
				last.text += text.substring(index, pos);
			}
			this.footer = text.substring(pos);
			index = text.length;
			break;
			
		} else {
			pos++;
			if (last == null) {
				this.header = text.substring(0, pos);
			} else {
				last.text += text.substring(index, pos);
			}
			index = pos;
		}
	}
	
	if (last == null) {
		this.header = text.substring(0);
	} else {
		last.text += text.substring(index);
	}
	
	this.body.forEach((smi) => {
		if (smi.text.length > 0) {
			if (smi.text[0] == '\n') {
				smi.text = smi.text.substring(1);
			}
			if (smi.text.length > 1 && smi.text[smi.text.length - 1] == '\n') {
				smi.text = smi.text.substring(0, smi.text.length - 1);
			}
		}
	});
	
	return this;
}

SmiFile.prototype.toSyncs = function() {
	const result = [];
	
	if (this.body.length > 0) {
		let i = 0;
		let last = null;
		for (; i + 1 < this.body.length; i++) {
			const item = this.body[i];
			if (item.isEmpty()) { // skip은 ASS 변환 과정에서 따로 처리
				continue;
			}
			
			const next = this.body[i + 1];
			const end = (next.start) > 0 ? next.start : 0;
			const normalized = item.normalize(end, true); // forConvert=true - 페이드는 normalize하지 않고 유지
			if (normalized.length > 1) {
				for (let j = 0; j < normalized.length - 1; j++) {
					const sync = normalized[j].toSync();
					sync.end = normalized[j + 1].start;
					sync.endType = normalized[j + 1].syncType;
					sync.origin = item;
					result.push(sync);
				}
			}
			last = normalized[normalized.length - 1].toSync();
			last.end = end;
			last.endType = next.syncType;
			last.origin = item;
			result.push(last);
		}
		// 마지막 싱크
		{
			const item = this.body[i];
			if (item.text.replaceAll("&nbsp;", "").length > 0) {
				result.push(last = item.toSync());
				last.origin = item;
			}
		}
	}
	
	return result;
}
SmiFile.prototype.fromSyncs = function(syncs) {
	const smis = [];
	
	if (syncs.length > 0) {
		let i = 0;
		let last = null;
		smis.push(new Smi().fromSync(syncs[i]));
		smis.push(last = new Smi(syncs[i].end, syncs[i].endType, "&nbsp;"));
		
		for (i = 1; i < syncs.length; i++) {
			if (last.start == syncs[i].start) {
				last.fromAttrs(syncs[i].text);
			} else {
				smis.push(new Smi().fromSync(syncs[i]));
			}
			smis.push(last = new Smi(syncs[i].end, syncs[i].endType, "&nbsp;"));
		}
	}
	
	this.body = smis;
	return this;
}

// DefaultStyle는 상수
// Subtitle.DefaultStyle는 변수
window.DefaultStyle = {
		Fontname: ""
	,	Fontsize: 80
	,	PrimaryColour  : "#FFFFFF"
	,	SecondaryColour: "#FF0000"
	,	OutlineColour  : "#000000"
	,	BackColour     : "#000000"
	,	PrimaryOpacity  : 255
	,	SecondaryOpacity: 255
	,	OutlineOpacity  : 255
	,	BackOpacity     : 255
	,	Bold     : true
	,	Italic   : false
	,	Underline: false
	,	StrikeOut: false
	,	ScaleX: 100
	,	ScaleY: 100
	,	Spacing: 0
	,	Angle: 0
	,	BorderStyle: false
	,	Outline: 4
	,	Shadow: 0
	,	Alignment: 2
	,	MarginL: 64
	,	MarginR: 64
	,	MarginV: 40
	,	output: 3 // 0b01: SMI / 0b10: ASS / 0b11: SMI+ASS
	,	follow: ""
};
Subtitle.DefaultStyle = JSON.parse(JSON.stringify(DefaultStyle));
Subtitle.DefaultStyle.Fontname = "맑은 고딕";

SmiFile.StyleFormat = ["Fontname", "Fontsize", "PrimaryColour", "SecondaryColour", "OutlineColour", "BackColour", "Bold", "Italic", "Underline", "StrikeOut", "ScaleX", "ScaleY", "Spacing", "Angle", "BorderStyle", "Outline", "Shadow", "Alignment", "MarginL", "MarginR", "MarginV"];
SmiFile.toAssStyle = function(smiStyle, assStyle) {
	if (!assStyle) assStyle = {};
	assStyle.key = "Style";
	assStyle.Encoding = 1;
	
	smiStyle.Fontname = (!smiStyle.Fontname ? Subtitle.DefaultStyle.Fontname : smiStyle.Fontname);
	assStyle.Fontname = (smiStyle.Fontname);
	assStyle.Fontsize = (smiStyle.Fontsize);
	{ let fc = smiStyle.PrimaryColour   + (511 - smiStyle.PrimaryOpacity  ).toString(16).substring(1).toUpperCase(); assStyle.PrimaryColour   = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	{ let fc = smiStyle.SecondaryColour + (511 - smiStyle.SecondaryOpacity).toString(16).substring(1).toUpperCase(); assStyle.SecondaryColour = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	{ let fc = smiStyle.OutlineColour   + (511 - smiStyle.OutlineOpacity  ).toString(16).substring(1).toUpperCase(); assStyle.OutlineColour   = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	{ let fc = smiStyle.BackColour      + (511 - smiStyle.BackOpacity     ).toString(16).substring(1).toUpperCase(); assStyle.BackColour      = `&H${fc[7]}${fc[8]}${fc[5]}${fc[6]}${fc[3]}${fc[4]}${fc[1]}${fc[2]}`; }
	assStyle.Bold        = (smiStyle.Bold      ? -1 : 0);
	assStyle.Italic      = (smiStyle.Italic    ? -1 : 0);
	assStyle.Underline   = (smiStyle.Underline ? -1 : 0);
	assStyle.StrikeOut   = (smiStyle.StrikeOut ? -1 : 0);
	assStyle.ScaleX      = (smiStyle.ScaleX   );
	assStyle.ScaleY      = (smiStyle.ScaleY   );
	assStyle.Spacing     = (smiStyle.Spacing  );
	assStyle.Angle       = (smiStyle.Angle    );
	assStyle.BorderStyle = (smiStyle.BorderStyle ? 3 : 1);
	assStyle.Outline     = (smiStyle.Outline  );
	assStyle.Shadow      = (smiStyle.Shadow   );
	assStyle.Alignment   = (smiStyle.Alignment);
	assStyle.MarginL     = (smiStyle.MarginL  );
	assStyle.MarginR     = (smiStyle.MarginR  );
	assStyle.MarginV     = (smiStyle.MarginV  );
	return assStyle;
}
SmiFile.fromAssStyle = function(assStyle, smiStyle=null) {
	if (!smiStyle) smiStyle = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
	smiStyle.Fontname = (assStyle.Fontname == Subtitle.DefaultStyle.Fontname ? "" : assStyle.Fontname);
	smiStyle.Fontsize = Number(assStyle.Fontsize);
	{ let fc = assStyle.PrimaryColour  ; smiStyle.PrimaryColour   = `#${fc[8]}${fc[9]}${fc[6]}${fc[7]}${fc[4]}${fc[5]}`; smiStyle.PrimaryOpacity   = 255 - Number(`0x${fc[2]}${fc[3]}`); }
	{ let fc = assStyle.SecondaryColour; smiStyle.SecondaryColour = `#${fc[8]}${fc[9]}${fc[6]}${fc[7]}${fc[4]}${fc[5]}`; smiStyle.SecondaryOpacity = 255 - Number(`0x${fc[2]}${fc[3]}`); }
	{ let fc = assStyle.OutlineColour  ; smiStyle.OutlineColour   = `#${fc[8]}${fc[9]}${fc[6]}${fc[7]}${fc[4]}${fc[5]}`; smiStyle.OutlineOpacity   = 255 - Number(`0x${fc[2]}${fc[3]}`); }
	{ let fc = assStyle.BackColour     ; smiStyle.BackColour      = `#${fc[8]}${fc[9]}${fc[6]}${fc[7]}${fc[4]}${fc[5]}`; smiStyle.BackOpacity      = 255 - Number(`0x${fc[2]}${fc[3]}`); }
	smiStyle.Bold      = (assStyle.Bold      != 0);
	smiStyle.Italic    = (assStyle.Italic    != 0);
	smiStyle.Underline = (assStyle.Underline != 0);
	smiStyle.StrikeOut = (assStyle.StrikeOut != 0);
	smiStyle.ScaleX    = Number(assStyle.ScaleX   );
	smiStyle.ScaleY    = Number(assStyle.ScaleY   );
	smiStyle.Spacing   = Number(assStyle.Spacing  );
	smiStyle.Angle     = Number(assStyle.Angle    );
	smiStyle.BorderStyle = ((Number(assStyle.BorderStyle) & 2) != 0);
	smiStyle.Outline   = Number(assStyle.Outline  );
	smiStyle.Shadow    = Number(assStyle.Shadow   );
	smiStyle.Alignment = Number(assStyle.Alignment);
	smiStyle.MarginL   = Number(assStyle.MarginL  );
	smiStyle.MarginR   = Number(assStyle.MarginR  );
	smiStyle.MarginV   = Number(assStyle.MarginV  );
	return smiStyle;
}


SmiFile.toSaveStyle = function(style, isMain=false) {
	if (!style) return "";
	if (style.follow) {
		return (style.comment ? "\n" + style.comment : "");
	}
	
	const styleForSmi = ["PrimaryColour","Italic","Underline","StrikeOut"];
	const styleForAss = SmiFile.StyleFormat;
	const result = [];
	
	let forAss = style.withAss; // ASS 활성화 시 스타일 전체 저장
	if (!forAss) { // ASS 스타일 건드린 후 비활성화한 경우 값 보존
		for (let i = 0; i < styleForAss.length; i++) {
			const name = styleForAss[i];
			if (style[name] != Subtitle.DefaultStyle[name]) {
				if (name == "Fontname" && style.Fontname == "") {
					// 폰트 기본값
					continue;
				} else if (name == "Fontsize" && style.Fontsize == 0) {
					// 글씨크기 0은 ASS 출력 제외를 위한 속성
					continue;
				}
				forAss = true;
				break;
			}
		}
	}
	
	if (forAss) {
		const assStyle = SmiFile.toAssStyle(style);
		SmiFile.StyleFormat.forEach((key) => {
			result.push(assStyle[key]);
		});
		
	} else if (!isMain) { // 메인 홀드는 SMI 스타일만 건드릴 수 없음
		let forSmi = false;
		for (let i = 0; i < styleForSmi.length; i++) {
			const name = styleForSmi[i];
			if (style[name] != Subtitle.DefaultStyle[name]) {
				forSmi = true;
				break;
			}
		}
		
		if (forSmi) {
			// SMI 기본 스타일
			result.push(style.Fontname);
			result.push(style.PrimaryColour);
			result.push(style.Italic    ? 1 : 0);
			result.push(style.Underline ? 1 : 0);
			result.push(style.StrikeOut ? 1 : 0);
		}
	}
	
	return result.join(",") + (style.comment ? "\n" + style.comment : "");
}
SmiFile.parseStyle = function(comment) {
	const style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
	if (comment.startsWith("<")) {
		// 홀드 스타일 초기 문법
		const attr = Smi.toAttrs(comment)[0];
		if (attr.fn) style.Fontname = attr.fn;
		if (attr.fc) style.PrimaryColour = "#" + attr.fc;
		if (attr.i) style.Italic = true;
		if (attr.u) style.Underline = true;
		if (attr.s) style.StrikeOut = true;
	} else {
		// 홀드 스타일 현행 문법
		const lines = comment.split("\n");
		if (lines[0].trim().length == 0) {
			style.isDefault = true; // comment만 있는 경우
		} else {
			const infoStyle = lines[0].split(",");
			if (infoStyle.length == 5) {
				// 기본 스타일
				style.Fontname      = infoStyle[0];
				style.PrimaryColour = infoStyle[1];
				style.Italic    = (infoStyle[2] == 1);
				style.Underline = (infoStyle[3] == 1);
				style.StrikeOut = (infoStyle[4] == 1);
			} else {
				// ASS 변환용 스타일 포함
				const assStyle = {};
				SmiFile.StyleFormat.forEach((key, i) => {
					assStyle[key] = infoStyle[i];
				});
				SmiFile.fromAssStyle(assStyle, style);
			}
		}
		if (lines.length > 1) {
			style.comment = lines.slice(1).join("\n");
		}
	}
	return style;
}
SmiFile.styleToSmi = function(style) {
	let opener = "";
	let closer = "";
	
	if (style) {
		const font = [];
		/* SMI에선 적용하지 않기로 함
		if (style.Fontname) {
			const fs = style.Fontname.startsWith("@") ? style.Fontname.substring(1) : style.Fontname;
			font.push(`face="${fs}"`);
		}
		*/
		if (style.PrimaryColour != Subtitle.DefaultStyle.PrimaryColour && style.PrimaryColour != "#000000") {
			font.push(`color="${ style.PrimaryColour }"`);
		}
		if (font.length) {
			opener = `<font ${ font.join(" ") }>`;
			closer = "</font>";
		}
	}
	if (style.Italic   ) { opener = opener + "<i>"; closer = "</i>" + closer; }
	if (style.Underline) { opener = opener + "<u>"; closer = "</u>" + closer; }
	if (style.StrikeOut) { opener = opener + "<s>"; closer = "</s>" + closer; }
	
	return [opener, closer];
}
SmiFile.prototype.normalize = function(withComment=false) {
	const smis = [];
	smis.push(...this.body);
	
	let preset = null;
	{
		const lines = this.header.split("\n");
		if (lines.length >= 3
		 && lines[0] == "<!-- Style"
		 && lines[2] == "-->") {
			preset = SmiFile.styleToSmi(SmiFile.parseStyle(lines[1].trim()));
		}
	}
	
	if (preset) {
		smis.forEach((smi) => {
			if (htmlToText(smi.text).replaceAll("　", " ").trim()) {
				smi.text = preset.join(smi.text);
				// 태그 재구성
				smi.fromAttrs(smi.toAttrs(false));
			}
		});
	}
	
	const result = Smi.normalize(smis, withComment);
	this.body = result.result;
	return result;
}
SmiFile.prototype.antiNormalize = function() {
	const result = [this];
	
	// 역정규화
	for (let i = 0; i < this.body.length; i++) {
		const smi = this.body[i];
		
		// 주석 시작점 찾기
		if (!smi.text.startsWith("<!-- End=")) {
			continue;
		}
		
		// 주석 끝 찾기
		const commentEnd = smi.text.indexOf("-->");
		if (commentEnd < 0) {
			continue;
		}
		
		// 주석이 여기에서 온전히 끝났을 경우
		let comment = smi.text.substring(9, commentEnd).trim();
		const afterComment = smi.text.substring(commentEnd + 3).trim();
		
		comment = comment.replaceAll("-​-", "--").replaceAll("<​", "<").replaceAll("​>", ">");
		try {
			const index = comment.indexOf("\n");
			const syncEnd = Number(index < 0 ? comment : comment.substring(0, index));
			
			// 자동 생성 내용물 삭제하고 주석 내용물 복원
			if (index > 0) {
				comment = comment.substring(index + 1);
			}
			// 내포 홀드 분리는 원본 복원 끝나고 해야 함
			if (comment.startsWith("Hold=")) {
				continue;
			}
			
			let removeStart = i + (index < 0 ? 0 : 1);
			let removeEnd = removeStart;
			for(; removeEnd < this.body.length; removeEnd++) {
				if (this.body[removeEnd].start >= syncEnd) {
					break;
				}
			}
			if (comment.length > 6 && comment.substring(0, 6).toUpperCase() == "<SYNC ") {
				let newBody = new SmiFile(comment).body;
				if (i > 0) {
					if (!newBody  [0    ].text.replaceAll("&nbsp;", "").trim()
					 && !this.body[i - 1].text.replaceAll("&nbsp;", "").trim()) {
						// 메인홀드 앞쪽이 공백싱크면서 주석 내용물도 공백싱크로 시작할 경우 중복 제거
						newBody = newBody.slice(1);
					}
					newBody = this.body.slice(0, i).concat(newBody);
				}
				if (removeEnd < this.body.length
						&& !this.body[removeEnd         ].text.replaceAll("&nbsp;", "").trim()
						&& !newBody  [newBody.length - 1].text.replaceAll("&nbsp;", "").trim()) {
					this.body = newBody.concat(this.body.slice(removeEnd + 1));
				} else {
					this.body = newBody.concat(this.body.slice(removeEnd));
				}
				// 이중변환 재해석 필요할 수 있음
				i--;
				
			} else {
				this.body[i].text = comment;
				this.body.splice(removeStart, removeEnd - removeStart);
				i--;
			}
			
		} catch (e) {
			console.log(e);
		}
	}
	
	// 내포 홀드 분리
	for (let i = 0; i < this.body.length; i++) {
		const smi = this.body[i];
		
		// 주석 시작점 찾기
		if (!smi.text.startsWith("<!-- End=")) {
			continue;
		}
		
		// 주석 끝 찾기
		const commentEnd = smi.text.indexOf("-->");
		if (commentEnd < 0) {
			continue;
		}
		
		// 주석이 여기에서 온전히 끝났을 경우
		let comment = smi.text.substring(9, commentEnd).trim();
		const afterComment = smi.text.substring(commentEnd + 3).trim();
		
		comment = comment.replaceAll("-​-", "--").replaceAll("<​", "<").replaceAll("​>", ">");
		try {
			const index = comment.indexOf("\n");
			const syncEnd = Number(index < 0 ? comment : comment.substring(0, index));
			
			// 자동 생성 내용물 삭제하고 주석 내용물 복원
			if (index > 0) {
				comment = comment.substring(index + 1);
			}
			// 여기선 내포 홀드만 처리함
			if (!comment.startsWith("Hold=")) {
				continue;
			}
			comment = comment.split("\n");
			let style = null;
			if (comment.length > 1) {
				style = SmiFile.parseStyle(comment[1]);
			} else {
				style = JSON.parse(JSON.stringify(Subtitle.DefaultStyle));
				style.follow = "setting";
			}
			comment = comment[0];
			
			let removeEnd = i + (index < 0 ? 0 : 1);
			for(; removeEnd < this.body.length; removeEnd++) {
				if (this.body[removeEnd].start >= syncEnd) {
					break;
				}
			}
			
			let removeStart = i;
			if (removeEnd < this.body.length
					&& !this.body[removeEnd].text.replaceAll("&nbsp;", "").trim()) {
				// 바로 다음이 공백 싱크면 내포 홀드에 포함
				removeEnd++;
			}
			const hold = new SmiFile();
			hold.body = this.body.splice(removeStart, removeEnd - removeStart);
			hold.body[0].text = afterComment;
			hold.antiNormalize();
			hold.next = this.body[removeStart];
			hold.style = style;
			
			hold.name = comment = comment.substring(5);
			hold.pos = 1;
			const nameIndex = comment.indexOf("|");
			if (nameIndex) {
				try {
					hold.pos = Number(comment.substring(0, nameIndex));
				} catch (e) {
					console.log(e);
				}
				hold.name = comment.substring(nameIndex + 1);
			}
			result.push(hold);
			
			if (removeStart > 0
					&& !!this.body[removeStart - 1].text.replaceAll("&nbsp;", "").trim()) {
				// 내포 홀드 분리 후 메인 홀드에 종료싱크 넣어줘야 하는 경우
				const newBody = this.body.slice(0, removeStart);
				newBody.push(new Smi(hold.body[0].start, hold.body[0].syncType, "&nbsp;"));
				newBody.push(...this.body.slice(removeStart));
				this.body = newBody;
			}
			i--;
			
		} catch (e) {
			console.log(e);
		}
	}
	
	return result;
}


/******* SRT *******/

window.Srt = Subtitle.Srt = function(start, end, text) {
	this.start = start ? Math.round(start) : 0;
	this.end   = end   ? Math.round(end  ) : 0;
	this.text = text ? text : "";
}

Srt.prototype.toText = function() {
	return `${Srt.toSrtTime(this.start)} --> ${Srt.toSrtTime(this.end)}\n${this.text}\n`;
}
Srt.srt2text = (srts) => {
	let result = "";
	srts.forEach((srt) => {
		result += srt.toText() + "\n";
	});
	return result;
}
// 팟플레이어에서 SRT 자막에서 태그 읽힌다고 SMI 태그 쓰는 경우가 있음
Srt.colorToAttr   = Smi.colorToAttr;
Srt.colorFromAttr = Smi.colorFromAttr
Srt.prototype.toAttrs = function() { return Smi.toAttrs(this.text.replaceAll("\n", "<br>")); };
Srt.prototype.fromAttrs = Smi.prototype.fromAttrs;

Srt.prototype.toSync = function() {
	return new SyncAttr(this.start, this.end, null, null, this.toAttrs());
}
Srt.prototype.fromSync = function(sync) {
	this.start = sync.start;
	this.end = sync.end;
	if (sync.origin && sync.origin.constructor == Smi) {
		this.text = sync.origin.text.replaceAll("\n", "").replaceAll("<br>", "\n");
	} else {
		this.fromAttrs(sync.text);
	}
	return this;
}

Srt.toSrtTime = (time=0) => {
	time = Subtitle.optimizeSync(time);
	const h = Math.floor(time / 3600000);
	const m = Math.floor(time / 60000) % 60;
	const s = Math.floor(time / 1000) % 60;
	const ms= Math.floor(time % 1000);
	return `${intPadding(h)}:${intPadding(m)}:${intPadding(s)},${intPadding(ms, 3)}`;
}

window.SrtFile = Subtitle.SrtFile = function(text) {
	this.body = [];
	if (text) {
		this.fromText(text);
	}
}
SrtFile.prototype.toText = function() {
	const items = [];
	this.body.forEach((srt, i) => {
		items.push((i + 1) + "\n" + srt.toText());
	});
	return items.join("\n");
}
SrtFile.REG_SRT_SYNC = /^([0-9]{2}:){1,2}[0-9]{2}[,.][0-9]{2,3}( )*-->( )*([0-9]{2}:){1,2}[0-9]{2}[,.][0-9]{2,3}( )*$/;
SrtFile.prototype.fromText = function(text) {
	const lines = text.replaceAll("\r\n", "\n").split("\n");
	const items = [];
	let last = { start: 0, end: 0, lines: [], length: 0 };
	let lastLength = 0;
	
	lines.forEach((line) => {
		if (line) {
			if (isFinite(line)) {
				// 숫자뿐인 대사줄 or 싱크 시작 불분명
				last.lines.push(line);
				last.length = Math.max(last.length, lastLength); // 기존 숫자뿐인 줄은 대사줄로 편입
				lastLength = last.lines.length;
				
			} else {
				if (SrtFile.REG_SRT_SYNC.test(line)) {
					// 새 싱크 시작
					last.lines.length = last.length;
					items.push(last = { start: 0, end: 0, lines: [], length: 0 });
					const syncs = line.split("-->");
					{	// 시작 싱크
						const times = syncs[0].trim().replaceAll(",", ".").split(":");
						let start = Number(times[0]) * 60 + Number(times[1]);
						if (times.length > 2) {
							start = start * 60 + Number(times[2]);
						}
						last.start = Math.round(start * 1000);
					}
					{	// 종료 싱크
						const times = syncs[1].trim().replaceAll(",", ".").split(":");
						let end = Number(times[0]) * 60 + Number(times[1]);
						if (times.length > 2) {
							end = end * 60 + Number(times[2]);
						}
						last.end = Math.round(end * 1000);
					}
					lastLength = 0;
					
				} else {
					// 대사줄 추가
					last.lines.push(line);
					last.length = last.lines.length;
				}
			}
		} else {
			// 공백줄 or 싱크 종료 불분명
			last.lines.push(line);
		}
	});
	last.lines.length = last.length;
	
	this.body = [];
	items.forEach((item) => {
		this.body.push(new Srt(item.start, item.end, item.lines.join("\n")));
	});
	
	return this;
}

SrtFile.prototype.toSyncs = function() {
	const result = [];
	this.body.forEach((srt) => {
		result.push(srt.toSync());
	});
	return result;
}

SrtFile.prototype.fromSyncs = function(syncs) {
	this.body = [];
	syncs.forEach((sync) => {
		this.body.push(new Srt().fromSync(sync));
	});
	return this;
}
