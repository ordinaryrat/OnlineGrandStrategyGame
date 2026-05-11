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
	flag_section.innerHTML = "";
	const this_flag = country_flag_images[current_turn["for"]].cloneNode(true);
	flag_section.appendChild(this_flag);
}

function getTileConnections(tile, end_tile, path) {
	const end_tile_x = centers[end_tile][0];
	const end_tile_y = centers[end_tile][1];
	
	var return_queue = [];

	const tile_connections = connections[tile_names[tile]];
//	console.log(`Tile: ${tile}`);
//	console.log(`Tile Connections: ${JSON.parse(JSON.stringify(tile_connections))}`);
	for (var i = 0; i < tile_connections.length; i++) {
		const this_tile = tile_names.indexOf(tile_connections[i]);
//		const heuristic = Math.sqrt((centers[this_tile][0] - end_tile_x)*(centers[this_tile][0] - end_tile_x) + (centers[this_tile][1] - end_tile_y)*(centers[this_tile][1] - end_tile_y)) + Math.sqrt((centers[this_tile][0] - centers[tile][0])*(centers[this_tile][0] - centers[this_tile][0]) + (centers[this_tile][1] - centers[tile][1])*(centers[this_tile][1] - centers[tile][1]));
		const heuristic = Math.sqrt((centers[this_tile][0] - end_tile_x)*(centers[this_tile][0] - end_tile_x) + (centers[this_tile][1] - end_tile_y)*(centers[this_tile][1] - end_tile_y)) + (path.length * 100); // Path length is worth 100. Originally had it just as length of tiles. Recall movement does not care about that.
//		console.log(`Getting heuristic between ${tile_names[this_tile]} and end tile as ${heuristic}`);
		return_queue.push([this_tile, heuristic, path.concat([this_tile])]);
	}
	return return_queue;
}

function getQueueMinHeuristic(queue) {
	// Finds smallest heuristic value in the given list (called queue). Returns index
	
	// Queue Values: [tile, heuristic, path]. Only care about heuristic here
	var min_value = queue[0][1];
	var min_value_index = 0;
	
	for (var i = 1; i < queue.length; i++) {
		if (queue[i][1] < min_value) {
			min_value = queue[i][1];
			min_value_index = i;
		}
	}
	return min_value_index;
}

function aStarSearch(start_tile, end_tile) {
	var queue = [[start_tile, 0, [start_tile]]]; // Called queue but doesn't act like an actual queue. Just stores a list of tiles that can be done
	
	var current_path = [];
	while ((current_path.length < 1 || current_path[current_path.length - 1] != end_tile) && queue.length > 0) {
//		console.log(JSON.parse(JSON.stringify(queue)));
		const selected_index = getQueueMinHeuristic(queue);
		current_path = queue[selected_index][2];
//		console.log(`Selecting ${tile_names[queue[selected_index][0]]}`);
		
		if (queue[selected_index][0] == end_tile) {
			return current_path;
		}
		
		queue = queue.concat(getTileConnections(queue[selected_index][0], end_tile, current_path));
		queue.splice(selected_index, 1);
	}
	return []; // Means failure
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
	document.title = data.name + " - AAOnline";
	
	game_folder = data.folder;
	
	map_size = data.map_size;
	// game_folder --> folder where game info is held
	// data.positions --> list containing positions of each tile
	// We might (will) need tile names
	
	// console.log(data.map_size);

	game_div.style.position = "absolute";
	game_div.style.backgroundColor = data.background_color;
	
	centers = data.centers;
	connections = data.connections;
	
	tile_data = data.tile_data;
	
	game_canvas.width = game_div.clientWidth;
	game_canvas.height = game_div.clientHeight;
	
	const tile_positions = data.positions;
	tile_images = new Array(data.positions.length);
	tile_owners = data.owners;
	countries = data.countries;
	country_data = data.country_data;
	players_countries = data.players_and_countries;
	units_template_data = data.units_template_data;
	
	countries.forEach(loadFlagImage);
	
	tile_names = data.tiles;
	
	for (i = 0; i < tile_positions.length; i++) {
		const this_tile = new Image();
		const [x, y] = tile_positions[i];
		
		const tile_owner = tile_owners[i];
		const tile_color = country_data[tile_owner]["color"];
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
		this_tile.src = `static/games/${game_folder}/tiles/${i}.png`;
	}
	// console.log("here");
	const relief_image = document.createElement("img");
	relief_image.src = `static/games/${game_folder}/relief.png`;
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
		unit_image.src = `static/games/${game_folder}/units/${unit.owner}/${unit.unit_type}.png`;
		console.log(unit);
		if (!(unit.unit_type in unit_images)) {
			// Might as well get the hovered ones from here as well
			const unit_data_image = new Image();
			
			unit_data_image.onload = function() {
				[unit_image_data, hovered_source] = getDataTileColor(unit_data_image, -1, modifier=30);
				unit_images[unit.unit_type] = unit_image_data;
				hovered_unit_images[unit.unit_type] = hovered_source;
			}
			
			unit_data_image.src = `static/games/${game_folder}/units/${unit.owner}/${unit.unit_type}.png`;
		}
		
		
		unit_image.style.left = `${centers[unit.location][0]}px`;
		unit_image.style.top = `${centers[unit.location][1]}px`;
		unit_image.style.position = "absolute";
		unit_image.style.zIndex = "3";
		
		unit_image.id = unit.id;
		
		const template_here = units_template_data[unit.unit_type];
		
		units_data[unit.id] = {"movement_points": template_here["Movement"], "hit_points": template_here["HitPoints"]};
		
		
		units_section.appendChild(unit_image);
		
		// unit_image.addEventListener('mouseenter', (e) => {	
			// if (current_turn["for"] == current_country) {
				// const unit_here = e.currentTarget;
				// if (current_country == units_per_id[unit_here.id]["owner"]) { 
					// unit_here.src = hovered_unit_images[units_per_id[unit_here.id]["type"]];
				// }
			// }
		// });
		// unit_image.addEventListener('mouseleave', (e) => {	
			// const unit_here = e.currentTarget;
			// unit_image.src = `static/games/${game_folder}/units/${unit.owner}/${unit.unit_type}.png`;
		// });
	}

	game_div.addEventListener('scroll', (e) => {	
		mapRespondToMouse(-1);
	});
	game_div.addEventListener('mousemove', (e) => {	
		mapRespondToMouse(e);
	});
	game_div.addEventListener('click', (e) => {	
		// console.log(game_div.scrollTop);
		const clickX = game_div.scrollLeft + (e.pageX - 5);
		const clickY = game_div.scrollTop + (e.pageY - 65);
		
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
				
				if (selected_unit == unit_id) {
					selected_unit = -1;
					ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);
				} else {
					selected_unit = unit_id;
				}
				break;
			}
				
		}
		if (got_click) {
			return;
		}
		
		const tiles = tiles_section.children;
		
		for (i = 0; i < tiles.length; i += 1) {
			const tile_id = parseInt(tiles[i].id);
			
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
				const start_tile = units_per_id[selected_unit]["location"];
				const end_tile = tile_id;
				const path = aStarSearch(start_tile, end_tile);
				
				const selected_units_movement_here = units_data[selected_unit]["movement_points"]; // should be min of group instead
				if (!(selected_units_movement_here < path.length - 1)) {
					makeMove("move", {"unit": selected_unit, "from": tile_names[units_per_id[selected_unit]["location"]],"to": tile_names[tile_id]});
					units_data[selected_unit]["movement_points"] -= path.length - 1;
				}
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

function mapRespondToMouse(e) {
	var clickX;
	var clickY;
	if (e == -1) {
		clickX = game_div.scrollLeft + (current_mouse_x - 5);
		clickY = game_div.scrollLeft + (current_mouse_y - 5);
	} else {
		current_mouse_x = e.pageX;
		current_mouse_y = e.pageY;
		clickX = game_div.scrollLeft + (e.pageX - 5);
		clickY = game_div.scrollTop + (e.pageY - 65);
	}
	
	if (clickX < 0 || clickY < 0) {
		return;
	}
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
			
			const unhovered_unit_source = `static/games/${game_folder}/units/${units_per_id[unit_id]["owner"]}/${units_per_id[unit_id]["type"]}.png`;
			
			if (clickX < unit_x || clickY < unit_y) {
				if (unit_id != selected_unit) {
					units[i].src = unhovered_unit_source;
				}
				continue;
			}
			if (clickX > unit_x + unit_image.width || clickY > unit_y + unit_image.height) {

				if (unit_id != selected_unit) {
					units[i].src = unhovered_unit_source;
				}
				continue;
			}

			
			const x_pos = clickX - unit_x;
			const y_pos = clickY - unit_y;
			
			if (unit_image.data[4 * (x_pos + (y_pos * unit_image.width)) + 3] === 0) {
				if (unit_id != selected_unit) {
					units[i].src = unhovered_unit_source;
				}
				if (unit_id != selected_unit) {
					units[i].src = unhovered_unit_source;
				}
				continue;
			}
			
			if (tile_owners[unit_id]) {

				tile_owners[unit_id] = 0;
			} else {
				tile_owners[unit_id] = 1;
			}
			console.log(unit_id);
			got_click = true;
				
			if (current_turn["for"] == current_country) {
				if (current_country == units_per_id[unit_id]["owner"]) { 
					units[i].src = hovered_unit_images[units_per_id[unit_id]["type"]];
				}
			}
			unit_info_div.style.display = "flex";
			
			const unit_type_name = units_per_id[unit_id]["type"];
			unit_label_text.innerText = unit_type_name;
			
			unit_icon_image.innerHTML = "";
			
			const unit_image_for_icon = new Image();
			unit_image_for_icon.src = `static/games/${game_folder}/units/${units_per_id[unit_id]["owner"]}/${unit_type_name}.png`;
			unit_image_for_icon.width = 45;
			unit_image_for_icon.width = 27;
			
			unit_icon_image.appendChild(unit_image_for_icon);
			
			unit_current_owner_text.innerText = units_per_id[unit_id]["owner"];
			unit_current_owner_flag.innerHTML = "";
			unit_current_owner_flag.appendChild(country_flag_images[units_per_id[unit_id]["owner"]]);
			
			unit_stats_text.innerText = `(${units_template_data[unit_type_name]["Attack"]} ATT, ${units_template_data[unit_type_name]["Defense"]} DEF, ${units_data[unit_id]["hit_points"]}/${units_template_data[unit_type_name]["HitPoints"]} HIT, ${units_data[unit_id]["movement_points"]}/${units_template_data[unit_type_name]["Movement"]} MOV)`;

			
			tile_info_div.style.display = "none";
			tile_move_div.style.display = "none";
			break;
		}
			
	}
	if (got_click) {
		return;
	}
	const tiles = tiles_section.children;
	
	var got_any = false;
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
		
		if (tile_image.data[4 * (x_pos + (y_pos * tile_image.width)) + 3] === 0 || 4 * (x_pos + (y_pos * tile_image.width)) + 3 > tile_image.data.length) {
			continue;
		}
		
		if (selected_unit != -1 && units_per_id[selected_unit]["location"] != tile_id) {
			ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);
			const start_tile = units_per_id[selected_unit]["location"];
			const end_tile = tile_id;
			
			const path = aStarSearch(start_tile, end_tile);
			
			if (path.length != 0) {
				for (var i = 0; i < path.length - 1; i++) {
					const this_scaling = game_canvas.width / game_canvas.clientWidth;
					
					const start_x = this_scaling * (centers[path[i]][0] - game_div.scrollLeft);
					const start_y = this_scaling * (centers[path[i]][1] - game_div.scrollTop);
					const end_x = this_scaling * (centers[path[i + 1]][0] - game_div.scrollLeft);
					const end_y = this_scaling * (centers[path[i + 1]][1] - game_div.scrollTop);						


					ctx.lineWidth = 5;
					ctx.strokeStyle = "red";
					
					ctx.beginPath();
					ctx.moveTo(start_x, start_y);
					ctx.lineTo(end_x, end_y);
					ctx.stroke();
					
					// Draw Arrow
					const theta = Math.atan2(end_y - start_y, end_x - start_x);
					const edge_length = 10;
					const x1 = end_x - edge_length * Math.cos(theta - Math.PI / 4);
					const y1 = end_y - edge_length * Math.sin(theta - Math.PI / 4);

					const x2 = end_x - edge_length * Math.cos(theta + Math.PI / 4);
					const y2 = end_y - edge_length * Math.sin(theta + Math.PI / 4);
										
					ctx.moveTo(end_x, end_y);

					ctx.lineTo(x1, y1);
					ctx.lineTo(x2, y2);

					ctx.lineTo(end_x, end_y);
					ctx.closePath();
					ctx.stroke();
					ctx.fillStyle = "red";
					ctx.fill();
				}
			}
					
			tile_move_div.style.display = "flex";

			tile_move_to_text.innerText = "to " + tile_names[tile_id];
			tile_move_cost_text.innerText = "Movement Cost: " + (path.length - 1);
			
			const selected_units_movement_here = units_data[selected_unit]["movement_points"];
			tile_move_unit_left_text.innerText = "Movement Left: " + (selected_units_movement_here - (path.length - 1)) + "/" + 1; // will need to be adjusted when we do multiple units
			
			tile_info_div.style.display = "none";
			unit_info_div.style.display = "none";
			
			tile_move_possible_error.style.display = "none";
			if (selected_units_movement_here < path.length - 1) {
				tile_move_possible_error.innerText = "Error: Not enough movement points!";
				tile_move_possible_error.style.display = "flex";
			}
			
		} else {
			if (selected_unit != -1) {
				ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);
			}
			tile_info_div.style.display = "flex";

			tile_hovered_text.innerText = tile_names[tile_id];
			tile_value_text.innerText = tile_data[tile_names[tile_id]]["value"]
			tile_current_owner_text.innerText = tile_owners[tile_id];

			tile_current_owner_flag.innerHTML = "";
			tile_current_owner_flag.appendChild(country_flag_images[tile_owners[tile_id]]);
			
			tile_value_div.style.display = "flex";
			tile_current_owner_div.style.display = "flex";
			tile_info_div.style.display = "flex";
			unit_info_div.style.display = "none";
			tile_move_div.style.display = "none";
		}
		got_any = true;
		
		break;
	}
	
	if (!got_any) {
		tile_hovered_text.innerText = "None";
		tile_value_div.style.display = "none";
		tile_current_owner_div.style.display = "none";
		tile_info_div.style.display = "flex";
		unit_info_div.style.display = "none";
		tile_move_div.style.display = "none";
	}
}

function loadFlagImage(country) {
	const new_flag_image = new Image();
	new_flag_image.src = `static/games/${game_folder}/flags/${country_data[country]["flag"]}`;
	new_flag_image.width = 45;
	new_flag_image.height = 27;
	country_flag_images[country] = new_flag_image;
}

function initializeMinimap() {
	// Minimap must have correct dimensions.
	map_minimap_scale = (right_bar.offsetWidth * 0.75)/Math.max(map_size[0], map_size[1]);
	// Main constraint is width of interface div. assuming maps won't be so vertically large that they exceed the height but not the width.
	
	mini_map.style.width = `${Math.round(map_size[0] * map_minimap_scale)}px`;
	mini_map.style.height = `${Math.round(map_size[1] * map_minimap_scale)}px`;
	
	map_location_box.style.width = `${game_div.offsetWidth * map_minimap_scale}px`;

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
