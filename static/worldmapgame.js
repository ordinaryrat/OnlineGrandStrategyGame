function setUpForWorldMapGame(game_id, data) {
	const map_svg = document.createElement("svg");
	map_svg.id = "map_svg";
	
	map_svg.style.width = "200";
	map_svg.style.height = "200";
	
	map_svg.classList.add("map_over");
	game_div.appendChild(map_svg);
	for (i = 0; i < 100; i++) {
		const new_tile = document.createElement("polygon");
		
		
		// Perhaps the python code can send in the map and all svg details from map files
		new_tile.setAttribute.points = "100,10 150,190 50,190";
		new_tile.setAttribute.style = "fill:lime;stroke:purple;stroke-width:3";
		map_svg.appendChild(new_tile);
		
		tiles.push(new_tile);
	}
}