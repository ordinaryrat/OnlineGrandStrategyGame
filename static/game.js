async function makeMove(type, content) {
	socket.emit("move_made", 
		({
			game: game_id,
			account: account,
			type: type,
			details: content
		})
	);
}
function refreshTurnSection() {
	country_playing_text.innerText = current_turn["name"];
	if (current_turn["for"] == current_country) {
		if (!document.getElementById("endsectionturnbutton")) {
			var end_section_turn_button = document.createElement("button");
			end_section_turn_button.id = "endsectionturnbutton";
			end_section_turn_button.innerText = "END";
			end_section_turn_button.onclick = function() {
				makeMove("endmove");
			};
			
			
			right_bar.appendChild(end_section_turn_button);
		}
	} else {
		var end_section_turn_button = document.getElementById("endsectionturnbutton");
		if (end_section_turn_button) {
			end_section_turn_button.remove();
		}
	}
}

async function loadGame(game_id) {
	const response = await fetch("/get_init_game_data", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			"game": game_id
		})
	});
	// console.log(response);
	var data = await response.json();
	
	map_size = data.map_size;
	// data.folder --> folder where game info is held
	// data.positions --> list containing positions of each tile
	// We might (will) need tile names
	
	// console.log(data.map_size);

	game_div.style.position = "absolute";
	game_div.style.backgroundColor = data.background_color;
	
	centers = data.centers;
	
	const tile_positions = data.positions;
	tile_images = new Array(data.positions.length);
	tile_owners = data.owners;
	countries = data.countries;
	players_countries = data.players_and_countries;
	
	tile_names = data.tiles;
	
	for (i = 0; i < tile_positions.length; i++) {
		const this_tile = new Image();
		const [x, y] = tile_positions[i];
		
		const tile_owner = tile_owners[i];
		const tile_color = countries[tile_owner]["color"];
		const id = i;
		
		this_tile.onload = function() {
			const tile_image = document.createElement("img");
			var tile_data;
			[tile_data, tile_image.src] = getDataTileColor(this_tile, tile_color);
			
			tile_image.style.left = `${x}px`;
			tile_image.style.top = `${y}px`;
			tile_image.style.position = "absolute";
			
			tile_image.classList.add("ignorepointerevents")
			
			tile_image.setAttribute("role", "button");
			tile_image.id = `${id}`;
			tiles_section.appendChild(tile_image);
			
			tile_images[id] = tile_data;
		};
		this_tile.src = `static/games/${data.folder}/tiles/${i}.png`;
	}
	// console.log("here");
	const relief_image = document.createElement("img");
	relief_image.src = `static/games/${data.folder}/relief.png`;
	relief_image.style.position = "absolute";
	// relief_image.style.left = "20px";
	// relief_image.style.top = "80px";
	relief_image.style.zIndex = "2";
	relief_image.classList.add("ignorepointerevents");
	game_div.appendChild(relief_image);
	
	units_per_id = data.units_per_id;
	
	console.log(data.units);
	for (unit in data.units) {
		unit = data.units[unit];
		const unit_image = document.createElement("img");
		unit_image.src = `static/games/${data.folder}/units/${unit.owner}/${unit.unit_type}.png`;
		console.log(unit);
		if (!(unit.unit_type in unit_images)) {
			// Might as well get the hovered ones from here as well
			const unit_data_image = new Image();
			
			unit_data_image.onload = function() {
				[unit_image_data, hovered_source] = getDataTileColor(unit_data_image, -1, modifier=30);
				unit_images[unit.unit_type] = unit_image_data;
				hovered_unit_images[unit.unit_type] = hovered_source;
			}
			
			unit_data_image.src = `static/games/${data.folder}/units/${unit.owner}/${unit.unit_type}.png`;
		}
		
		
		unit_image.style.left = `${centers[unit.location][0]}px`;
		unit_image.style.top = `${centers[unit.location][1]}px`;
		unit_image.style.position = "absolute";
		unit_image.style.zIndex = "3";
		
		unit_image.id = unit.id;
		
		units_section.appendChild(unit_image);
		
		unit_image.addEventListener('mouseenter', (e) => {	
			if (current_turn["for"] == current_country) {
				const unit_here = e.currentTarget;
				if (current_country == units_per_id[unit_here.id]["owner"]) { 
					unit_here.src = hovered_unit_images[units_per_id[unit_here.id]["type"]];
				}
			}
		});
		unit_image.addEventListener('mouseleave', (e) => {	
			const unit_here = e.currentTarget;
			unit_image.src = `static/games/${data.folder}/units/${unit.owner}/${unit.unit_type}.png`;
		});
	}

	game_div.addEventListener('click', (e) => {	
		// console.log(game_div.scrollTop);
		const clickX = game_div.scrollLeft + (e.pageX - 20);
		const clickY = game_div.scrollTop + (e.pageY - 80);
		
		// console.log(clickX);
		// console.log(clickY);
		var got_click = false;
		
		// Should not be clickable on units, if its not your turn
		if (current_turn["for"] == current_country) {		
			const units = units_section.children;
			
			for (i = 0; i < units.length; i += 1) {
				const unit_id = units[i].id;
				const unit_data = units_per_id[unit_id];
				
				const unit_image = unit_images[unit_data.type];
				
				const unit_x = parseInt(units[i].style.left);
				const unit_y = parseInt(units[i].style.top);
				
				if (clickX < unit_x || clickY < unit_y) {
					continue;
				}
				if (clickX > unit_x + unit_image.width || clickY > unit_y + unit_image.height) {
					continue;
				}
				
				const x_pos = clickX - unit_x;
				const y_pos = clickY - unit_y;
				
				if (unit_image.data[4 * (x_pos + (y_pos * unit_image.width)) + 3] === 0) {
					continue;
				}
				
				if (tile_owners[unit_id]) {
					tile_owners[unit_id] = 0;
				} else {
					tile_owners[unit_id] = 1;
				}
				console.log(unit_id);
				got_click = true;
				
				selected_unit = unit_id;
				break;
			}
				
		}
		if (got_click) {
			return;
		}
		
		const tiles = tiles_section.children;
		
		for (i = 0; i < tiles.length; i += 1) {
			var tile_id = parseInt(tiles[i].id);
			
			const tile_image = tile_images[tile_id];
			
			const tile_x = parseInt(tiles[i].style.left);
			const tile_y = parseInt(tiles[i].style.top);
			
			if (clickX < tile_x || clickY < tile_y) {
				continue;
			}
			if (clickX > tile_x + tile_image.width || clickY > tile_y + tile_image.height) {
				continue;
			}
			
			const x_pos = clickX - tile_x;
			const y_pos = clickY - tile_y;
			
			if (tile_image.data[4 * (x_pos + (y_pos * tile_image.width)) + 3] === 0) {
				continue;
			}
			
			// Selects the tile here!
			if (selected_unit != -1) { 
				makeMove("move", {"unit": selected_unit, "from": tile_names[units_per_id[selected_unit]["location"]],"to": tile_names[tile_id]});
			}			
			
			break;
		}
		
		
	});
	mini_map.onmousedown = function() { scroll_mini_map = true; };
	
	mini_map.onmousemove = (e) => {
		if (scroll_mini_map) {			
			const mini_map_rect = mini_map.getBoundingClientRect();
			
			const relative_click_x_pos = e.clientX - mini_map_rect.left;
			const relative_click_y_pos = e.clientY - mini_map_rect.top;
			
			// console.log(relative_click_x_pos);
			// console.log(relative_click_y_pos);
			
			game_div.scrollLeft = relative_click_x_pos / map_minimap_scale; 
			game_div.scrollTop = relative_click_y_pos / map_minimap_scale;
		}
	};
	initializeMinimap();
	
	current_turn = data.current_turn;
	
	// We may need to have options at some points for having multiple countries for one player
	current_country = players_countries[account];
	
	refreshTurnSection();
}
function initializeMinimap() {
	// Minimap must have correct dimensions.
	map_minimap_scale = (right_bar.offsetWidth * 0.75)/Math.max(map_size[0], map_size[1]);
	// Main constraint is width of interface div. assuming maps won't be so vertically large that they exceed the height but not the width.
	
	mini_map.style.width = `${Math.round(map_size[0] * map_minimap_scale)}px`;
	mini_map.style.height = `${Math.round(map_size[1] * map_minimap_scale)}px`;
	
	map_location_box.style.width = `${game_div.offsetWidth * map_minimap_scale}px`;
	console.log(game_div.offsetHeight);
	map_location_box.style.height = `${game_div.offsetHeight * map_minimap_scale}px`;
	map_location_box.style.left = "0px";
	map_location_box.style.top = "0px";
	
	game_div.onscroll = function(){
		map_location_box.style.left = `${game_div.scrollLeft * map_minimap_scale}px`;
		map_location_box.style.top = `${game_div.scrollTop * map_minimap_scale}px`;
	};
}

function getDataTileColor(image, color, modifier=-1) {	
	// This only needs to be done since the image may have opacity
	// Apparently getImageData has width, height parameters
	var temp_canvas = document.createElement("canvas");
	var temp_drawer = temp_canvas.getContext("2d");
	
	// console.log(typeof image);
	var canvas_image;
	if (image instanceof ImageData) {
		temp_canvas.width = image.width;
		temp_canvas.height = image.height;
		canvas_image = image;
	} else {
		temp_canvas.width = image.naturalWidth;
		temp_canvas.height = image.naturalHeight;
		temp_drawer.drawImage(image, 0, 0);
		canvas_image = temp_drawer.getImageData(0, 0, temp_canvas.width, temp_canvas.height);
	}
	
	// console.log(color);
	// console.log(canvas_image.data);
	var image_data = canvas_image.data;
	
	if (modifier != -1) {
		for (l = 0; l < image_data.length; l+= 4) {
			if (image_data[l + 3] != 0) {
				image_data[l] = Math.min(image_data[l] + modifier, 255);
				image_data[l + 1] = Math.min(image_data[l + 1] + modifier, 255);
				image_data[l + 2] = Math.min(image_data[l + 2] + modifier, 255);			
			}
		}
	} else {
		for (l = 0; l < image_data.length; l+= 4) {
			if (image_data[l + 3] != 0) {
				image_data[l] = color[0];
				image_data[l + 1] = color[1];
				image_data[l + 2] = color[2];			
			}
			// Don't need to worry about transparency for now at least
		}
	}
	// console.log(image_data);
	// console.log(canvas_image);
	temp_drawer.putImageData(canvas_image, 0, 0);
	
	return [canvas_image, temp_canvas.toDataURL()];
}

function getPixelAlpha(image, x, y) {
	var temp_canvas = document.createElement("canvas");
	var temp_drawer = temp_canvas.getContext("2d");
	
	
	temp_canvas.width = image.width;
	temp_canvas.height = image.height;
	
	temp_drawer.drawImage(image, -x, -y);
	var imageData = temp_drawer.getImageData(0, 0, 1, 1);
	
	
	return imageData.data;
}