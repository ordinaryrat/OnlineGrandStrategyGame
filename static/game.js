async function loadGame(game_id) {
	const response = await fetch("/get_game_data", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		}
	});
	console.log(response);
	var data = await response.json();
	
	
}