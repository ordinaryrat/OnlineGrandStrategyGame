function setCookie(cname, cvalue, exdays) {
	const d = new Date();
	d.setTime(d.getTime() + (exdays * 24 * 60 * 60 * 1000));
	let expires = "expires="+d.toUTCString();
	document.cookie = cname + "=" + cvalue + ";" + expires + ";path=/";
}

function getCookie(cname) {
	let name = cname + "=";
	let ca = document.cookie.split(';');
	for(let i = 0; i < ca.length; i++) {
		let c = ca[i];
		while (c.charAt(0) == ' ') {
			c = c.substring(1);
		}
		if (c.indexOf(name) == 0) {
			return c.substring(name.length, c.length);
		}
	}
	return "";
}

function loginForm() {
	document.body.innerHTML += '<h1 id="toptext">Login</h1> <form id="usercontrolform"> <label for="username">Username:</label><br> <input type="text" id="username"><br> <label for="password">Password:</label><br> <input type="password" id="password" name="password"> </form>'
	
	const response_label = document.createElement("h5");
	response_label.id = "responselabel";
	document.body.appendChild(response_label);
	
	const new_button_log_in = document.createElement("button");
	new_button_log_in.id = "Login";
	
	new_button_log_in.onclick = function() {
		logIn();
	};
	new_button_log_in.innerText = "Log In";
	
	document.body.appendChild(new_button_log_in);
	
	const new_button_sign_up = document.createElement("button");
	new_button_sign_up.id = "Sign Up";
	
	new_button_sign_up.onclick = function() {
		new_button_sign_up.innerText = "Sign Up";
		new_button_log_in.innerText = "Go to Log In";
		
		document.getElementById("toptext").innerText = "Sign Up";
		
		document.getElementById("usercontrolform").appendChild(document.createElement("br"));
		
		const new_checkbutton = document.createElement("input");
		new_checkbutton.type = "checkbox";
		new_checkbutton.id = "signupcheckbox";
		new_checkbutton.name = "signupcheckbox";
		new_checkbutton.value = "accepted";
		
		const new_label = document.createElement("label");
		new_label.for = "signupcheckbox";
		new_label.innerText = "please be nice 🥺";
		
		document.getElementById("usercontrolform").appendChild(new_checkbutton);
		document.getElementById("usercontrolform").appendChild(new_label);
		
		new_button_sign_up.onclick = function() {
			signUp();
		}
		new_button_log_in.onclick = function() {
			document.body.innerHTML = "<script> loginForm(); </script>";
			loginForm();
		}
	};
	new_button_sign_up.innerText = "Go to Sign Up";
	
	document.body.appendChild(new_button_sign_up);
}

async function signUp() {
	const username = document.getElementById("username").value;
	const password = document.getElementById("password").value;
	const check_box_value = document.getElementById("signupcheckbox").checked;
	
	if (!check_box_value) {
		document.getElementById("responselabel").innerText = "Please check the box";
		document.getElementById("responselabel").style = "color:Tomato;";
		return;
	}
	const response = await fetch("/submit_signup", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			username: username,
			password: password
		})
	});
	var data = await response.json();
	if (!data.valid) {
		document.getElementById("responselabel").innerText = data.issue;
		document.getElementById("responselabel").style = "color:Tomato;";
	} else {
		document.getElementById("responselabel").innerText = data.issue;
		document.getElementById("responselabel").style = "color:Green;";
	}
}

async function logIn() {
	const response = await fetch("/submit_login", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			username: document.getElementById("username").value,
			password: document.getElementById("password").value
		})
	});
	var data = await response.json();
	if (!data.valid) {
		document.getElementById("responselabel").innerText = data.issue;
		document.getElementById("responselabel").style = "color:Tomato;";
		return;
	} else {
		document.getElementById("responselabel").innerText = data.issue;
		document.getElementById("responselabel").style = "color:Green;";
	}
	setCookie("account", document.getElementById("username").value, 365);
	window.location.href = "../";
}

async function loadMaps() {
	response = await fetch("/get_maps_list", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
	});
			
	data = await response.json();
	
	const game_select_list = document.getElementById("selectedgame");
	
	for (i = 0; i < data.maps.length; i++) {
		const new_option = document.createElement("option");
		
		new_option.innerText = data.maps[i];
		
		game_select_list.appendChild(new_option);
	}
}

async function refreshGameList() {
	document.getElementById("lobbyholder").innerHTML = "";
	
	const response = await fetch("/get_game_list", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			account: getCookie("account")
		})
	});
	
	var data = await response.json();
	const games = data.games;
	console.log(games);
	for (i = 0; i < games.length; i++) {
		const game = games[i];
		
		var new_game_bar = document.createElement("div");
		new_game_bar.classList.add("gamebardiv");
		
		var new_game_name_label = document.createElement("h5");
		new_game_name_label.innerText = game.name;
		
		var new_game_host_label = document.createElement("h6");
		new_game_host_label.innerText = "Host: " + game.host;
		
		var new_game_players_label = document.createElement("h6");
		var new_game_players_text = "Players: ";
		
		for (p = 0; p < game.players.length; p++) {
			new_game_players_text += game.players[p] + ", ";
		}
		
		var new_game_game_label = document.createElement("h6");
		new_game_game_label.innerText = "Game: " + game.name.toString();
		
		new_game_players_label.innerText = new_game_players_text;
		
		var new_game_join_button = document.createElement("button");
		new_game_join_button.id = game.game_id;;		
		new_game_join_button.innerText = "Join Game";		
		new_game_join_button.onclick = function() {
			joinGame(this.id);
		}
		
		new_game_bar.appendChild(new_game_name_label);
		new_game_bar.appendChild(new_game_game_label);
		new_game_bar.appendChild(new_game_host_label);
		new_game_bar.appendChild(new_game_players_label);
		new_game_bar.appendChild(new_game_join_button);
		
		document.getElementById("lobbyholder").appendChild(new_game_bar);
	}
}

async function createGame() {
	const response = await fetch("/create_game", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			account: getCookie("account"),
			game_name: document.getElementById("gamename").value,
			map_choice: document.getElementById("selectedgame").value
		})
	});
	
	var data = await response.json();
	if (data.valid) {
		joinGame(data.new_game_id);
	}
}

async function joinGame(game_id) {
	socket.emit("join_game", 
		({
			game: game_id,
			account: getCookie("account")
		})
	);
	window.location.href = "/room?game=" + game_id;
}

async function goIntoGame(game_id) {
	// socket.emit("join_game", 
		// ({
			// game: game_id,
			// account: getCookie("account")
		// })
	// );
	
	await fetch("/get_game_data", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	});
	
	window.location.href = "/ingame?game=" + game_id;
}

async function leaveGame(game_id) {
	socket.emit("leave_game", 
		({
			game: game_id,
			account: getCookie("account")
		})
	);
	window.location.href = "../";
}

async function refreshGameInfo(game_id) {
	const response = await fetch("/get_game_info", {
		method: "POST",
		cache: "no-store",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			game: game_id
		})
	});
	
	var data = await response.json();
	game = data.game;
	
	if (data.valid) {
		document.getElementById("gamename").innerText = "Game Name: " + data.name;
		document.getElementById("gamehost").innerText = "Host: " + data.host;
		document.getElementById("gameid").innerText = "Game Id: " + data.id;
		document.getElementById("game").innerText = "Game: " + data.game;
		
		document.getElementById("gameplayerlist").innerHTML = "";
		const players = data.players;
		
		const account_name = getCookie("account");
		
		var is_host = false;
		if (data.host == account_name) {
			is_host = true;
		}
		
		for (i = 0; i < players.length; i++) {
			var new_player_div = document.createElement("div");
			new_player_div.classList.add("ingameplayerdiv");
			
			var new_player_label = document.createElement("h5");
			new_player_label.innerText = players[i];
			
			
			new_player_div.appendChild(new_player_label);
			
			if (is_host && account_name != players[i]) {
				const new_player_kick_button = document.createElement("button");
				new_player_kick_button.innerText = "Kick";
				new_player_kick_button.id = players[i];
				new_player_kick_button.onclick = function() {
					socket.emit("kick_player", 
						({
							game: game_id,
							account: this.id
						})
					);
				};
				
				new_player_div.appendChild(new_player_kick_button);
			}
			
			document.getElementById("gameplayerlist").appendChild(new_player_div);
		}
		document.getElementById("startgamesection").innerHTML = "";
		if (is_host) {
			const new_button = document.createElement("button");
			new_button.innerText = "Start Game";
			new_button.onclick = function() {
				socket.emit("start_game", 
					({
						game: game_id
					})
				);
			};
			
			document.getElementById("startgamesection").appendChild(new_button);
		}
	}
	refreshGameParameters(game_id);
}

async function sendChatMessage(game_id) {
	const chat_message_string = document.getElementById("chatmessage").value;
	if (chat_message_string == "") {
		return;
	}
	socket.emit("send_chat_message", 
		({
			game: game_id,
			account: getCookie("account"),
			chat_message: chat_message_string
		})
	);
	document.getElementById("chatmessage").value = "";
}

async function refreshChat(game_id) {
	const response = await fetch("/get_game_chat", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			game: game_id
		})
	});	
	
	var data = await response.json();
	if (data.valid) {
		const chat = data.chat;
		document.getElementById("chatbar").innerHTML = "";
		for (i = 0; i < chat.length; i++) {
			const new_chat_message = document.createElement("h6");
			new_chat_message.innerHTML = "<i><b>" + chat[i].account + ":</i></b> " + chat[i].message;
			document.getElementById("chatbar").appendChild(new_chat_message);
		}
	}
}

async function setUpForGame(game_id) {
	// Get Game
	var response = await fetch("/get_game_info", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			game: game_id
		})
	});
	
	var data = await response.json();
	
	game = data.game;
	
	is_host = data.host == account;
	
	// Initializing Game
	if (data.valid) {
		
	}
}

async function delegateClick(position, click_type) {
	const rect = game_div.getBoundingClientRect();
	const click_x_pos = (position.clientX - rect.left);
	const click_y_pos = (position.clientY - rect.top);
	
	mouse_down = click_type;
	
}

async function refreshGameParameters(game_id) {
	const game_selection_panel = document.getElementById("gameselection");
	game_selection_panel.innerHTML = "";
	
	
	const response = await fetch("/get_game_info", {
		method: "POST",
		cache: "no-store",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			game: game_id
		})
	});
	var data = await response.json();
}

async function inputHandler(event, clicked) {
	// if (event.keyCode == 97 || event.keyCode == 65) {
		// move_key[0] = clicked;
	// }
	// else if (event.keyCode == 100 || event.keyCode == 68) {
		// move_key[1] = clicked;
	// }
	// else if (event.keyCode == 119 || event.keyCode == 87) {
		// move_key[2] = clicked;
	// }
	// else if (event.keyCode == 115 || event.keyCode == 83) {
		// move_key[3] = clicked;
	// }
}

async function startGame(game) {
	await fetch("/load_init_game_data", {
		method: "POST",
		cache: "no-store",

		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			game: game_id
		})
	});
	socket.emit("start_game", 
		({
			game: game_id,
			account: getCookie("account")
		})
	);
	// Server should send a socket request that gets all players into a game when it is done initializing
}
