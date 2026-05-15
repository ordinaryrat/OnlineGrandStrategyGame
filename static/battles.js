async function openBattle(location, battle_here) {
	// First check if no attackers/defenders at start of battle (in which case no interface is opened)
	if (battle_here["attackers"].length == 0 || battle_here["defenders"].length == 0) {
		socket.emit("progress_battle", 
			({
				game: game_id,
				account: account,
				battle_location: location
			})
		);
	}
}
