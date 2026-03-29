async function refreshLeaderboard() {
	const response = await fetch("/get_leaderboard", {
		method: "POST",
		cache: "no-store",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			action: "clicked",
			game: selected_game_option.value
		})
	});
	var data = await response.json();
	
	if (selected_game_option.value == "mazegame") {
		var element_div = document.createElement("div");
		element_div.classList.add("leaderboardheader");
		
		var text_span = document.createElement("span");
		text_span.innerText = "#";
		element_div.appendChild(text_span);
		
		text_span = document.createElement("span");
		text_span.innerText = "Account";
		element_div.appendChild(text_span);
		
		text_span = document.createElement("span");
		text_span.innerText = "Date";
		element_div.appendChild(text_span);
		
		text_span = document.createElement("span");
		text_span.innerText = "Time (s)";
		element_div.appendChild(text_span);
		
		leaderboardpanel.appendChild(element_div);
		
		for (i = 0; i < data.data.length; i++) {
			element_div = document.createElement("div");
			element_div.classList.add("leaderboard");
			
			text_span = document.createElement("span");
			text_span.innerText = i + 1;
			element_div.appendChild(text_span);
			
			text_span = document.createElement("span");
			text_span.innerText = data.data[i].account;
			element_div.appendChild(text_span);
			
			text_span = document.createElement("span");
			text_span.innerText = data.data[i].date;
			element_div.appendChild(text_span);
			
			text_span = document.createElement("span");
			text_span.innerText = data.data[i].time;
			element_div.appendChild(text_span);
			
			leaderboardpanel.appendChild(element_div);
			
		}
	}
}