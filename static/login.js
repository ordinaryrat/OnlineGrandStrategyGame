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