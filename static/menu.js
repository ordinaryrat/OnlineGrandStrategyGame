async function updateStatSection() {
	const response = await fetch("/get_site_statistics", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	});
	var data = await response.json();
	
	total_member_count.innerText = ` Total Members: ${data.member_count}`;
	total_map_count.innerText = ` Total Maps: ${data.map_count}`;
	total_online_member_count.innerText = ` Currently Online Members: ${data.user_count}`;
	total_ongoing_game_count.innerText = ` Currently Ongoing Games: ${data.ongoing_games}`;
}

async function loadElements(account) {
	var response = await fetch('/parts/navbar.html');
	document.getElementById('navbarplaceholder').innerHTML = await response.text();
	
	if (account != "") {
		const login_frame = document.getElementById("navbarlogin");
		login_frame.innerText = "";
		
		const account_text = document.createElement("h4");
		account_text.innerText = account;
		
		const account_icon = document.createElement("img");
		
		const account_profile_picture_source = `/static/media/profilepictures/${account}.png`;
		
		$.ajax({
			url: account_profile_picture_source,
			type: 'HEAD',
			error: function()
			{
				account_icon.src = "/static/media/defaultprofilepicture.png";
			},
			success: function()
			{
				account_icon.src = account_profile_picture_source;
			}
		});
		
		account_icon.classList.add("navbarprofilepicture");
		
		login_frame.appendChild(account_icon);
		login_frame.appendChild(account_text);
		
		login_frame.href = "\account"
	}
	
	// response = await fetch('/parts/footer.html');
	// document.getElementById('footerplaceholder').innerHTML = await response.text();
}

async function updateAccountSection() {
	const response = await fetch("/get_account_info", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	});
	console.log(response);
	var data = await response.json();
	var account_creation_date = data.creation_date;
	
	document.getElementById("registrationdate").innerText = `Registration Date: ${account_creation_date}`;
					
}
