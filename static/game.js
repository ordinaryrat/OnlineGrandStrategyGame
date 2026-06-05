async function makeMove(selected_units, to_tile, path_length) { 
	socket.emit("make_move", 
		({
			game: game_id,
			account: account,
			selected_units: selected_units,
			to_tile: to_tile,
			path_length: path_length
		})
	);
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
		if (path.indexOf(this_tile) != -1) {
			continue;
		}
		var heuristic;
		if (diplomacy[current_turn["for"]][tile_owners[this_tile]] === "WAR" && current_turn["type"] === "non-combat") {
			heuristic = Math.sqrt((centers[this_tile][0] - end_tile_x)*(centers[this_tile][0] - end_tile_x) + (centers[this_tile][1] - end_tile_y)*(centers[this_tile][1] - end_tile_y)) + (path.length * 200); // Path length is worth 100. Originally had it just as length of tiles. Recall movement does not care about that.
		} else {
			heuristic = Math.sqrt((centers[this_tile][0] - end_tile_x)*(centers[this_tile][0] - end_tile_x) + (centers[this_tile][1] - end_tile_y)*(centers[this_tile][1] - end_tile_y)) + (path.length * 100); // Path length is worth 100. Originally had it just as length of tiles. Recall movement does not care about that.
		}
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
		const selected_index = getQueueMinHeuristic(queue);
		current_path = queue[selected_index][2];
		
		if (queue[selected_index][0] == end_tile) {
			return current_path;
		}
		
		queue = queue.concat(getTileConnections(queue[selected_index][0], end_tile, current_path));
		queue.splice(selected_index, 1);
	}
	return []; // Means failure
}

function addUnitsToBottomBar(units_to_add) {
	if (units_to_add.length) {
		if (selected_units.length && units_per_id[selected_units[0]]["location"] != units_per_id[units_to_add[0]]["location"]) {
			addUnitsToArmyDisplay(selected_units);
			selected_units = []; // If units on another tile are selected, we just get them from that tile.
			units_moving_images_div.innerHTML =  "";
			selected_units_div.innerHTML = "";
		}
		selected_units = selected_units.concat(units_to_add);
		
		for (var unit_here_i = 0; unit_here_i < units_to_add.length; unit_here_i++) {
			const unit_here = units_to_add[unit_here_i];
			console.log(units_to_add);
			const selected_unit_element = document.getElementById(`bottombar_${units_per_id[unit_here]["unit_type"]}_text`);
			const selected_unit_element_mouse = document.getElementById(`mousetooltip_${units_per_id[unit_here]["unit_type"]}_text`);
			if (selected_unit_element) {
				selected_unit_element.innerText = parseInt(selected_unit_element.innerText) + 1;
				selected_unit_element_mouse.innerText = parseInt(selected_unit_element_mouse.innerText) + 1;
			} else {
				const new_unit_move_div = document.createElement("div");
				const new_units_moving_mouse_tooltip_div = document.createElement("div");
				
				const new_unit_image = document.createElement("img");
				const new_unit_count_text = document.createElement("h5");
				const new_units_moving_mouse_tooltip_image = document.createElement("img");
				const new_units_moving_mouse_tooltip_count_text = document.createElement("h5");
				
				selected_units_div.classList.add("ignorepointerevents");
				new_units_moving_mouse_tooltip_div.classList.add("ignorepointerevents");
				new_units_moving_mouse_tooltip_image.classList.add("ignorepointerevents");
				new_units_moving_mouse_tooltip_count_text.classList.add("ignorepointerevents");
				
				new_unit_move_div.id = `bottombar_${units_per_id[unit_here]["unit_type"]}`;
				new_unit_count_text.id = `bottombar_${units_per_id[unit_here]["unit_type"]}_text`;
				new_units_moving_mouse_tooltip_div.id = `mousetooltip_${units_per_id[unit_here]["unit_type"]}`;
				new_units_moving_mouse_tooltip_count_text.id = `mousetooltip_${units_per_id[unit_here]["unit_type"]}_text`;
				
				new_unit_image.src = `static/games/${game_folder}/units/${units_per_id[unit_here]["owner"]}/${units_per_id[unit_here]["unit_type"]}.png`;
				new_units_moving_mouse_tooltip_image.src = `static/games/${game_folder}/units/${units_per_id[unit_here]["owner"]}/${units_per_id[unit_here]["unit_type"]}.png`;
				
				new_unit_image.style.height = "30px";
				
				new_unit_move_div.style.position = "relative";
				new_units_moving_mouse_tooltip_div.style.position = "relative";
				
				new_unit_count_text.style.position = "absolute";
				new_unit_count_text.style.left = "18px";
				new_unit_count_text.style.top = "-1px";
				new_unit_count_text.style.color = "#FFFFFF";
				
				new_units_moving_mouse_tooltip_count_text.style.position = "absolute";
				new_units_moving_mouse_tooltip_count_text.style.left = `${unit_images[units_per_id[unit_here]["unit_type"]].width/2}px`;
				new_units_moving_mouse_tooltip_count_text.style.top = `${(unit_images[units_per_id[unit_here]["unit_type"]].height/2) - 10}px`;
				new_units_moving_mouse_tooltip_count_text.style.color = "#FFFFFF";
				
				// Here put below into this text pos
				
				new_unit_count_text.innerText = 1;
				new_units_moving_mouse_tooltip_count_text.innerText = 1;
				
				new_unit_move_div.appendChild(new_unit_count_text);
				new_unit_move_div.appendChild(new_unit_image);		
				new_units_moving_mouse_tooltip_div.appendChild(new_units_moving_mouse_tooltip_count_text);
				new_units_moving_mouse_tooltip_div.appendChild(new_units_moving_mouse_tooltip_image);						
				
				units_moving_images_div.appendChild(new_unit_move_div);
				selected_units_div.appendChild(new_units_moving_mouse_tooltip_div);
			}	
		}
		removeUnitsToArmyDisplay(units_to_add);
//		const new_units_moving_mouse_tooltip_div = units_moving_images_div.cloneNode(true);
//		new_units_moving_mouse_tooltip_div.id = `mousetooltip_${units_per_id[unit_here]["unit_type"]}`;
//		const div_children_here = new_units_moving_mouse_tooltip_div.children;
//		for (var unit_here_i = 0; unit_here_i < units_to_add.length; unit_here_i++) {	
//			new_units_moving_mouse_tooltip_div.children[0].children[0].id = `mousetooltip_${units_per_id[unit_here]["unit_type"]}_text`;
//			new_units_moving_mouse_tooltip_div.children[0].children[0].style.top = `${(unit_images[units_per_id[unit_here]["unit_type"]].height/2) - 10}px`;
//			new_units_moving_mouse_tooltip_div.children[0].children[0].style.left = `${unit_images[units_per_id[unit_here]["unit_type"]].width/2}px`;
//			new_units_moving_mouse_tooltip_div.children[0].children[1].style.removeProperty("height");
//		}
	}
}

function removeUnitsToArmyDisplay(units_to_remove, destroy_original = false) {
	// Because this function uses the army values for these units, it needs to be done first before and units/armies are deleted.
	for (var this_unit_id = 0; this_unit_id < units_to_remove.length; this_unit_id++) {
		const unit_id = units_to_remove[this_unit_id];
		const army_size_value = parseInt(army_divs[units_per_id[unit_id]["army"]].children[1].innerText) - 1;
		army_divs[units_per_id[unit_id]["army"]].children[1].innerText = army_size_value;
		
		if (army_size_value === 0) {
			if (destroy_original) {
				army_divs[units_per_id[unit_id]["army"]].remove();
				army_images[units_per_id[unit_id]["army"]].remove();
			} else {
				army_divs[units_per_id[unit_id]["army"]].style.display = "none";
			}
		}
	}
}
function addUnitsToArmyDisplay(units_to_add) {
	for (var this_unit_id = 0; this_unit_id < units_to_add.length; this_unit_id++) {
		const unit_id = units_to_add[this_unit_id];
		const unit_army_div = army_divs[units_per_id[unit_id]["army"]];

		if (unit_army_div.style.display === "none") {
			unit_army_div.style.removeProperty("display");
		}
		const army_size_value = parseInt(unit_army_div.children[1].innerText) + 1;
		unit_army_div.children[1].innerText = army_size_value;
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
	var data = await response.json();
	document.title = data.name + " - AAOnline";
	
	console.log(data);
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
	
	max_dice_roll = data.max_dice_roll; // not sure if this will be used
	custom_dice = data.custom_dice;
	
	game_canvas.width = game_div.clientWidth;
	game_canvas.height = game_div.clientHeight;
	
	tile_positions = data.positions;
	tile_images = new Array(data.positions.length);
	tile_owners = data.owners;
	countries = data.countries;
	country_data = data.country_data;
	players_countries = data.players_and_countries;
	units_template_data = data.units_template_data;
	battles = data.battles;

	game_rules = data.game_rules;

	capitals = data.capitals;

	production_rules = data.production_rules;

	countries.forEach(loadFlagImage);
	
	tile_names = data.tiles;
	diplomacy = data.diplomacy;
	
	window.onkeyup = function(e) { 
		pressedKeys[e.keyCode] = false; 
	}
	window.onkeydown = function(e) { 
		pressedKeys[e.keyCode] = true; 
	}
	
	for (i = 0; i < tile_positions.length; i++) {
		const this_tile = new Image();
		const [x, y] = tile_positions[i];
		
		const tile_owner = tile_owners[i];
		const tile_color = country_data[tile_owner]["color"];
		const id = i;
		
		const tile_container_div = document.createElement("div");
		tile_container_div.classList.add("tilecontainerdiv");
		
		this_tile.onload = function() {
			for (var side = 0; side <= 2; side++) {
				if (side === 1 && !game_rules["worldwrap"]) {
					break;
				}
				const tile_image = document.createElement("img");
				var tile_data_here;
				[tile_data_here, tile_image.src] = getDataTileColor(this_tile, tile_color);
				
				tile_image.style.left = `${(map_size[0] * (side)) + x}px`;
				tile_image.style.top = `${y}px`;
				tile_image.style.position = "absolute";
					
				tile_image.classList.add("ignorepointerevents")
				
				tile_image.setAttribute("role", "button");
				tile_image.id = `${id}`;
				tiles_section.appendChild(tile_image);
				
				if (game_rules["worldwrap"]) {
					switch (side) {
						case 0:
							tile_l_imgs[id] = tile_image;
							break;
						case 1:
							tile_imgs[id] = tile_image;
							break;
						case 2:
							tile_r_imgs[id] = tile_image;
							break;
					}
				} else {
					tile_imgs[id] = tile_image;
				}
				
				tile_images[id] = tile_data_here;
				
				const new_minimap_tile_image = tile_image.cloneNode(true);
			
				new_minimap_tile_image.style.left = `${tile_positions[id][0]}px`;
				new_minimap_tile_image.style.top = `${tile_positions[id][1]}px`;
				minimap_holder_div.appendChild(new_minimap_tile_image);

				minimap_tile_imgs[id] = new_minimap_tile_image;	
				
			}	

			if (battles[id] != undefined) {
				const this_battle = battles[id];
				initiateBattleCosmetics(id, this_battle["attacking_country"], this_battle["defending_country"], direct_data=tile_data_here);
			}
		};
		this_tile.src = `static/games/${game_folder}/tiles/${i}.png`;

		tile_container_div.style.left = `${(map_size[0] * (side)) + x}px`;
		tile_container_div.style.top = `${y}px`;
		
		tile_container_div.style.width = `${(centers[id][0] - x) * 2}px`;
		tile_container_div.style.height = `${(centers[id][1] - y) * 2}px`;
		
		tile_container_div.style.position = "absolute";
		tile_container_div.style.alignItems = "center";
		tile_container_div.style.display = "flex";
		
		units_section.appendChild(tile_container_div);
		
		if (game_rules["worldwrap"]) {
			tile_unit_l_container_divs[id] = tile_container_div;
			
			const tile_c_container_div = tile_container_div.cloneNode(true);
			const tile_r_container_div = tile_container_div.cloneNode(true);
				
			tile_c_container_div.style.left = `${map_size[0] + x}px`;
			tile_r_container_div.style.left = `${(map_size[0] * 2) + x}px`;

			tile_c_container_div.style.top = `${y}px`;
			
			tile_c_container_div.style.width = `${(centers[id][0] - x) * 2}px`;
			tile_c_container_div.style.height = `${(centers[id][1] - y) * 2}px`;
			
			tile_c_container_div.style.position = "absolute";
			tile_c_container_div.style.alignItems = "center";
			tile_c_container_div.style.display = "flex";
	
			tile_r_container_div.style.top = `${y}px`;
			
			tile_r_container_div.style.width = `${(centers[id][0] - x) * 2}px`;
			tile_r_container_div.style.height = `${(centers[id][1] - y) * 2}px`;
			
			tile_r_container_div.style.position = "absolute";
			tile_r_container_div.style.alignItems = "center";
			tile_r_container_div.style.display = "flex";
		


			tile_unit_container_divs[id] = tile_c_container_div;
			tile_unit_r_container_divs[id] = tile_r_container_div;
		
			units_section.appendChild(tile_c_container_div);
			units_section.appendChild(tile_r_container_div);
		} else {
			tile_unit_container_divs[id] = tile_container_div;
		}
	}
	// console.log("here")k;


	for (var side = 0; side <= 2; side++) {
		if (side === 1 && !game_rules["worldwrap"]) {
			break;
		}
		const relief_image = document.createElement("img");
		relief_image.src = `static/games/${game_folder}/relief.png`;
		relief_image.style.position = "absolute";
		relief_image.style.left = `${side * map_size[0]}px`;
		// relief_image.style.top = "80px";
		relief_image.style.zIndex = "2";
		relief_image.classList.add("ignorepointerevents");
		game_div.appendChild(relief_image);
	}	
	units_per_id = data.units_per_id;
	armies_per_id = data.armies_per_id;
	armies_per_tile = data.armies_per_tile;
	
	var unit_data_images_temp = [];	
	
	for (var army_id in armies_per_id) {
		const army = armies_per_id[army_id];
		const army_div = document.createElement("div");
		const army_image = document.createElement("img");
		const army_unit_count = document.createElement("h5");	
	
		const army_unit_count_c = document.createElement("h5");	
		const army_unit_count_r = document.createElement("h5");	
	
		army_image.src = `static/games/${game_folder}/units/${army.owner}/${army.unit_type}.png`;
		army_image.classList.add("ignorepointerevents");
		
		if (!(army.unit_type in unit_images)) {
			// Might as well get the hovered ones from here as well	
			let new_promise = new Promise((resolve, reject) => {
				const unit_data_image = new Image();
				const unit_promise_index = unit_data_images_temp.length + 1;	
				unit_data_image.onload = function() {
					[unit_image_data, hovered_source] = getDataTileColor(unit_data_image, -1, modifier=30);
					unit_images[army.unit_type] = unit_image_data;
				
					if (hovered_unit_images[army.owner] === undefined) {
						hovered_unit_images[army.owner] = {};
					}
					hovered_unit_images[army.owner][army.unit_type] = hovered_source;
				
					army_unit_count.classList.add("ignorepointerevents");
					army_unit_count.style.position = "absolute";
					army_unit_count.style.left = `${unit_image_data.width/2}px`;
					army_unit_count.style.top = `${(unit_image_data.height/2) - 10}px`;
			
					if (game_rules["worldwrap"]) {
						army_unit_count_c.style.position = "absolute";
						army_unit_count_c.style.left = `${unit_image_data.width/2}px`;
						army_unit_count_c.style.top = `${(unit_image_data.height/2) - 10}px`;
					
						army_unit_count_r.style.position = "absolute";
						army_unit_count_r.style.left = `${unit_image_data.width/2}px`;
						army_unit_count_r.style.top = `${(unit_image_data.height/2) - 10}px`;

						army_unit_count_c.style.color = "#FFFFFF";
						army_unit_count_c.style.fontWeight = "bold";
						army_unit_count_c.innerText = army.unit_ids.length;

						army_unit_count_r.style.color = "#FFFFFF";
						army_unit_count_r.style.fontWeight = "bold";
						army_unit_count_r.innerText = army.unit_ids.length;
						
						console.log("Army unit count c");
						console.log(army_unit_count_c);
						console.log(army_div_c);

						army_div_c.appendChild(army_unit_count_c);
						army_div_r.appendChild(army_unit_count_r);
					}

					resolve(unit_images[army.unit_type].width);	
					// We are doing this purely to make sure that the file is actually loaded. This actually became an issue specifically with trying to make refreshes show the currently open battle	
				}
			
				unit_data_image.src = `static/games/${game_folder}/units/${army.owner}/${army.unit_type}.png`;
			});
			unit_data_images_temp.push(new_promise);
		}
		
		army_unit_count.style.color = "#FFFFFF";
		army_unit_count.style.fontWeight = "bold";
		army_unit_count.innerText = army.unit_ids.length;
		
		army_div.style.position = "relative";
		army_div.style.zIndex = "3";
		army_div.id = army_id;
		
		army_images[army_id] = army_image;
		
		army_div.appendChild(army_image);

		const army_div_c = army_div.cloneNode(true);
		const army_div_r = army_div.cloneNode(true);

		if (game_rules["worldwrap"]) {
			army_divs_l[army_id] = army_div;
			army_divs[army_id] = army_div_c;
			army_divs_r[army_id] = army_div_r;
		} else {
			army_divs[army_id] = army_div;
		}
		
		army_div.appendChild(army_unit_count);
	
		if (game_rules["worldwrap"]) {
			tile_unit_l_container_divs[army.location].appendChild(army_div);
			
			army_div_c.style.position = "relative";
			army_div_c.style.zIndex = "3";
			army_div_c.id = `${army_id}c`;

			army_div_r.style.position = "relative";
			army_div_r.style.zIndex = "3";
			army_div_r.id = `${army_id}r`;
		
			tile_unit_container_divs[army.location].appendChild(army_div_c);
			tile_unit_r_container_divs[army.location].appendChild(army_div_r);
		} else {
			tile_unit_container_divs[army.location].appendChild(army_div);
		}
		// unit_image.addEventListener('mouseenter', (e) => {	
			// if (current_turn["for"] == current_country) {
				// const unit_here = e.currentTarget;
				// if (current_country == units_per_id[unit_here.id]["owner"]) { 
					// unit_here.src = hovered_unit_images[units_per_id[unit_here.id]["unit_type"]];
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
	window.onmousedown = (e) => {
		//Just to begin dragging
		const base_click_x = e.pageX;
		const base_click_y = e.pageY;

		if (current_battle_open != -1) {
			const battle_bounding_rect = battle_holder_div.getBoundingClientRect();
			
			const interface_scale = parseFloat(battle_holder_div.style.scale);
			
//			battle_bounding_rect.width *= interface_scale;
//			battle_bounding_rect.height *= interface_scale;
			
			if (base_click_x > battle_bounding_rect.left && base_click_x < battle_bounding_rect.left + battle_bounding_rect.width && base_click_y > battle_bounding_rect.top && base_click_y < battle_bounding_rect.top + battle_bounding_rect.height) {
			
				mouse_y_pos_on_interface = (base_click_y - battle_bounding_rect.top);
				if (mouse_y_pos_on_interface < 75 * interface_scale) {
					holding_down_on_interface = 1;
					mouse_x_pos_on_interface = (base_click_x - battle_bounding_rect.left);
				}
//				console.log(mouse_x_pos_on_interface);
//				console.log(mouse_y_pos_on_interface);
			}
		}
		if (casualty_selection_div_open) {
			const casualty_selection_bounding_rect = casualty_selection_div.getBoundingClientRect();
			const interface_scale = parseFloat(casualty_selection_div.style.scale);
			
			if (base_click_x > casualty_selection_bounding_rect.left && base_click_x < casualty_selection_bounding_rect.left + casualty_selection_bounding_rect.width && base_click_y > casualty_selection_bounding_rect.top && base_click_y < casualty_selection_bounding_rect.top + casualty_selection_bounding_rect.height) {
				mouse_y_pos_on_interface = (base_click_y - casualty_selection_bounding_rect.top);
				if (mouse_y_pos_on_interface < 50 * interface_scale) {
					holding_down_on_interface = 2;
					mouse_x_pos_on_interface = (base_click_x - casualty_selection_bounding_rect.left); 	
				}		
			}
		}

		if (units_selected_div_open) {
			const unit_selection_bounding_rect = units_selected_section.getBoundingClientRect();
			const interface_scale = parseFloat(units_selected_section.style.scale);
			
			if (base_click_x > unit_selection_bounding_rect.left && base_click_x < unit_selection_bounding_rect.left + unit_selection_bounding_rect.width && base_click_y > unit_selection_bounding_rect.top && base_click_y < unit_selection_bounding_rect.top + unit_selection_bounding_rect.height) {
				mouse_y_pos_on_interface = (base_click_y - unit_selection_bounding_rect.top);
				if (mouse_y_pos_on_interface < 50 * interface_scale) {
					holding_down_on_interface = 3;
					mouse_x_pos_on_interface = (base_click_x - unit_selection_bounding_rect.left); 	
				}		
			}
		}

		if (unit_production_panel_open) {
			const unit_production_panel_rect = unit_production_panel.getBoundingClientRect();
			const interface_scale = parseFloat(unit_production_panel.style.scale);
			if (base_click_x > unit_production_panel_rect.left && base_click_x < unit_production_panel_rect.left + unit_production_panel_rect.width && base_click_y > unit_production_panel_rect.top && base_click_y < unit_production_panel_rect.top + unit_production_panel_rect.height) {
				mouse_y_pos_on_interface = (base_click_y - unit_production_panel_rect.top);
				if (mouse_y_pos_on_interface < 50 * interface_scale) {
					holding_down_on_interface = 4;
					mouse_x_pos_on_interface = (base_click_x - unit_production_panel_rect.left); 	
				}		
			}
		}
		
		if (unit_place_panel_open) {
			const unit_place_panel_rect = unit_place_panel.getBoundingClientRect();
			const interface_scale = parseFloat(unit_place_panel.style.scale);
			if (base_click_x > unit_place_panel_rect.left && base_click_x < unit_place_panel_rect.left + unit_place_panel_rect.width && base_click_y > unit_place_panel_rect.top && base_click_y < unit_place_panel_rect.top + unit_place_panel_rect.height) {
				mouse_y_pos_on_interface = (base_click_y - unit_place_panel_rect.top);
				if (mouse_y_pos_on_interface < 50 * interface_scale) {
					holding_down_on_interface = 5;
					mouse_x_pos_on_interface = (base_click_x - unit_place_panel_rect.left); 	
				}		
			}
		}
	};
	game_div.addEventListener('click', (e) => {	
		const base_click_x = e.pageX;
		const base_click_y = e.pageY;
		// console.log(game_div.scrollTop);
		if (current_battle_open != -1) {
			const battle_bounding_rect = battle_holder_div.getBoundingClientRect();
			if (base_click_x > battle_bounding_rect.left && base_click_x < battle_bounding_rect.left + battle_bounding_rect.width && base_click_y > battle_bounding_rect.top && base_click_y < battle_bounding_rect.top + battle_bounding_rect.height) {
				// So click on main battle interface.
				return;
			}
		}
		if (units_selected_div_open) {
			const unit_select_bounding_rect = units_selected_section.getBoundingClientRect();
			if (base_click_x > unit_select_bounding_rect.left && base_click_x < unit_select_bounding_rect.left + unit_select_bounding_rect.width && base_click_y > unit_select_bounding_rect.top && base_click_y < unit_select_bounding_rect.top + unit_select_bounding_rect.height) {
				return;
			}
		}
		
		const click_x = game_div.scrollLeft + (base_click_x - 5);
		const click_y = game_div.scrollTop + (base_click_y - 65);
		
//		console.log(click_x);
//		console.log(click_y);
		var got_click = false;
		
		// Should not be clickable on units, if its not your turn
		if (is_current_turn && (current_turn["type"] == "combat" || current_turn["type"] == "non-combat")) {		
			const mouse_touching_army = getCollisionWithUnits(click_x, click_y);
			if (mouse_touching_army != -1 && armies_per_id[mouse_touching_army]["owner"] == current_turn["for"]) {
				got_click = true;
				if (units_template_data[armies_per_id[mouse_touching_army]["unit_type"]]["Movement"] === 0) {
					return;
				}
				if (pressedKeys["17"]) { // 17 --> CTRL KEY
					var next_units_to_remove = [];
					const army_units = armies_per_id[mouse_touching_army]["unit_ids"];
					
					if (pressedKeys["16"]) { // 16 --> SHIFT KEY
						for (var i = 0; i < army_units.length; i++) {
							if (selected_units.indexOf(army_units[i]) != -1) {
								next_units_to_remove.push(army_units[i]);
							}
						}
					} else {
						for (var i = 0; i < army_units.length; i++) {
							if (selected_units.indexOf(army_units[i]) != -1) {
								next_units_to_remove.push(army_units[i]);
								break;
							}
						}
					}
					
					addUnitsToArmyDisplay(next_units_to_remove);
					if (next_units_to_remove.length && selected_units.length && units_per_id[selected_units[0]]["location"] == armies_per_id[mouse_touching_army]["location"]) {
						const selected_unit_element = document.getElementById(`bottombar_${armies_per_id[mouse_touching_army]["unit_type"]}_text`);
						const selected_tooltip_unit_element = document.getElementById(`mousetooltip_${armies_per_id[mouse_touching_army]["unit_type"]}_text`);
						var units_left_here = parseInt(selected_unit_element.innerText);
						
						for (var i = 0; i < next_units_to_remove.length; i++) {
							selected_units.splice(selected_units.indexOf(next_units_to_remove[i]), 1);
							if (units_left_here > 0) {
								units_left_here -= 1;
							}
						}
						selected_unit_element.innerText = units_left_here;
						selected_tooltip_unit_element.innerText = units_left_here;
						if (units_left_here == 0) {
							const selected_unit_div_element = document.getElementById(`bottombar_${armies_per_id[mouse_touching_army]["unit_type"]}`);
							selected_unit_div_element.remove();
							const selected_unit_mouse_tooltip_div_element = document.getElementById(`mousetooltip_${armies_per_id[mouse_touching_army]["unit_type"]}`);
							selected_unit_mouse_tooltip_div_element.remove();
						}
					}
				} else {
					var next_units_to_add = [];
					const army_units = armies_per_id[mouse_touching_army]["unit_ids"];
					if (pressedKeys["16"]) { // 16 --> SHIFT KEY
						for (var i = 0; i < army_units.length; i++) {
							if (selected_units.indexOf(army_units[i]) === -1) {
								next_units_to_add.push(army_units[i]);
							}
						}
					} else {
						for (var i = 0; i < army_units.length; i++) {
							if (selected_units.indexOf(army_units[i]) === -1) {
								next_units_to_add.push(army_units[i]);
								break;
							}
						}
					}
					addUnitsToBottomBar(next_units_to_add);
					mapRespondToMouse(-1);
				} 
			}				
		}
		if (got_click) {
			return;
		}
		
		
		if (!is_current_turn || !(current_turn["type"] == "combat" || current_turn["type"] == "non-combat" || current_turn["type"] == "place")) {
			return;
		}
		
		const tile_selected = getCollisionWithTiles(click_x, click_y);
		
		const this_country_here = current_turn["for"];
		if (current_turn["type"] == "place") {
			if (tile_selected !== -1) { 
				// Check for placement validity
				if (tile_owners[tile_selected] != this_country_here) {
					return;	
				}
	
				// Tile being clicked on and its place mode, so we should open placement panel
				unit_place_pnel_open = true;
				unit_place_panel.style.display = "flex";
				
				unit_placement_current_location = tile_selected;
				unit_place_panel_title.innerText = `Place Units in ${tile_names[tile_selected]}`;	

				select_placement_section.innerHTML = "";
			
				placement_selection_options = {};
			
				var invalid_units = 0;

				for (var unit_type_here in countries_current_purchases_placement[this_country_here]) {
					var invalid_to_place = false;
					console.log(units_template_data[unit_type_here]["RequiresUnits"]);
					var units_to_find = Array.from(units_template_data[unit_type_here]["RequiresUnits"]);	
					
					if (units_to_find.length > 0) {
						for (var this_army_id_num in armies_per_tile[tile_selected]) {
							const this_army_id = armies_per_tile[tile_selected][this_army_id_num];
							if (armies_per_id[this_army_id]["owner"] != this_country_here) {
								continue;
							}
							const found_unit_type = armies_per_id[this_army_id]["unit_type"];
							if (units_to_find.indexOf(found_unit_type) !== -1) {
								units_to_find.splice(units_to_find.indexOf(found_unit_type), 1);
							}
						}
					}
					if (units_to_find.length > 0) {
						invalid_to_place = true;	
					}
					var new_placement_panel_number_input = undefined;
					if (invalid_to_place || countries_current_purchases_placement[this_country_here][unit_type_here] === 0) {
						invalid_units++;
						placement_selection_options[unit_type_here] = undefined;
						if (Object.keys(placement_selection_options).length === Object.keys(countries_current_purchases_placement[this_country_here]).length) {
							var bounding_rect_at_bottom;
							if (new_placement_panel_number_input === undefined) {
								bounding_rect_at_bottom = select_placement_section.getBoundingClientRect();
							} else {
								bounding_rect_at_bottom = new_placement_panel_number_input.getBoundingClientRect();
							}
							const bounding_rect_at_top = select_placement_section.getBoundingClientRect();
							unit_place_panel.style.height = `${(bounding_rect_at_bottom.bottom - bounding_rect_at_top.top) + 45}px`;
						}
						continue;
					}

					const new_placement_panel_div = document.createElement("div");
					new_placement_panel_number_input = document.createElement("input");

					const select_max_of_unit_type_button = document.createElement("button");

					new_placement_panel_div.classList.add("armycasselectionpanel");

					const new_placement_panel_image = drawUnitSprite(army_id=-1, owner=this_country_here, unit_type=unit_type_here, count=countries_current_purchases_placement[this_country_here][unit_type_here]);		

					new_placement_panel_number_input.style.position = "relative";
					new_placement_panel_number_input.style.left = "10px";

					new_placement_panel_image.style.left = "5px";
					new_placement_panel_image.style.top = "0px";
	
					new_placement_panel_number_input.type = "number";
					new_placement_panel_number_input.max = `${countries_current_purchases_placement[this_country_here][unit_type_here]}`;	
					new_placement_panel_number_input.min = "0";
					new_placement_panel_number_input.value = "0";

					new_placement_panel_number_input.style.width = "30px";
					new_placement_panel_number_input.style.height = "15px";
	
					new_placement_panel_number_input.classList.add("getpointerevents");
					select_max_of_unit_type_button.classList.add("getpointerevents");
		
					unit_selection_options.push(new_placement_panel_number_input);		
					select_max_of_unit_type_button.innerText = "Max";
					select_max_of_unit_type_button.style.position = "relative";
					select_max_of_unit_type_button.style.left = "30px"; 
					select_max_of_unit_type_button.style.width = "40px";
					select_max_of_unit_type_button.style.height = "20px";
					
					const related_unit_selection_option = unit_selection_options.length - 1;					

					select_max_of_unit_type_button.onclick = function() {
						const related_option = unit_selection_options[related_unit_selection_option];
						related_option.value = parseInt(related_option.max);	
					}

					
					new_placement_panel_number_input.onchange = function() {
						var our_value = parseInt(this.value);
						const the_max = parseInt(this.max);
						
						if (our_value > the_max) {
							our_value = the_max;
						}
						if (our_value < 0) {
							our_value = 0;
						}
							
						this.value = our_value;	
					}
					
					new_placement_panel_div.appendChild(new_placement_panel_image);
					new_placement_panel_div.appendChild(new_placement_panel_number_input);
					new_placement_panel_div.appendChild(select_max_of_unit_type_button);
					
					placement_selection_options[unit_type_here] = new_placement_panel_number_input;
					select_placement_section.appendChild(new_placement_panel_div);

					if (Object.keys(placement_selection_options).length === Object.keys(countries_current_purchases_placement[this_country_here]).length) {
						const bounding_rect_at_bottom = select_placement_section.getBoundingClientRect();
						const bounding_rect_at_top = unit_place_panel.getBoundingClientRect();
						unit_place_panel.style.height = `${(bounding_rect_at_bottom.bottom - bounding_rect_at_top.top) + 45}px`;
					}
				}	
			}
			if (invalid_units === Object.keys(countries_current_purchases_placement[this_country_here]).length) {
				unit_place_panel_open = false;
				unit_place_panel.style.display = "none";
			}
			return;
		}
		

		if (pressedKeys["16"]) { // 16 --> SHIFT KEY
			if (selected_units.length && units_per_id[selected_units[0]].location != tile_selected) {
				addUnitsToArmyDisplay(selected_units);
				selected_units = [];
		        units_moving_images_div.innerHTML = "";
		        selected_units_div.innerHTML = "";
			}
			var next_units_to_add_from_tile = [];
			for (var army_id_here = 0; army_id_here < armies_per_tile[tile_selected].length; army_id_here++) {
				const army_owner = armies_per_id[armies_per_tile[tile_selected][army_id_here]]["owner"];
				if (army_owner !== current_turn["for"]) {
					continue;
				}
				if (units_template_data[armies_per_id[armies_per_tile[tile_selected][army_id_here]]["unit_type"]]["Movement"] === 0) {
					continue;
				}
		
				const army_units_here = armies_per_id[armies_per_tile[tile_selected][army_id_here]]["unit_ids"];
				console.log(selected_units);
				console.log(army_units_here);
				for (var units_id_here = 0; units_id_here < army_units_here.length; units_id_here++) {
					console.log(army_units_here[units_id_here]);
					if (selected_units.indexOf(army_units_here[units_id_here]) === -1) {
						next_units_to_add_from_tile.push(army_units_here[units_id_here]);
					}
				}
			}		
			addUnitsToBottomBar(next_units_to_add_from_tile);
			mapRespondToMouse(-1);
		} else if (pressedKeys["17"]) { // 17 --> CTRL KEY
			if (selected_units.length && units_per_id[selected_units[0]].location === tile_selected) {
		        units_moving_images_div.innerHTML = "";
		        selected_units_div.innerHTML = "";
				addUnitsToArmyDisplay(selected_units);
				
				selected_units = []; // Pretty simple since ctrl deselects all units on tile
				ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);	
				mapRespondToMouse(-1);			
			}
		} else if (tile_selected != -1 && selected_units.length) {
			const start_tile = units_per_id[selected_units[0]]["location"]; // all selected units must be on the same tile so the first units location will be the location of all of them
			const end_tile = tile_selected;
			const path = aStarSearch(start_tile, end_tile);
			
			const selected_units_movement_here = getArmyLowestMovement(selected_units);
			const selected_units_max_movement_here = getArmyMaxMovement(selected_units);
			
			var error_in_path = false;
			for (var path_i = 0; path_i < path.length; path_i++) {
				if (diplomacy[current_turn["for"]][tile_owners[path[path_i]]] === "WAR" && current_turn["type"] === "non-combat") {
					error_in_path = true;
					break;
				}
			}
			
			addUnitsToArmyDisplay(selected_units); 
			if (start_tile != end_tile && !(selected_units_max_movement_here < path.length - 1) && !error_in_path) {
				// Now that the server is carrying it all, this should be done to set this frontend to the exact same state as the others
				if (selected_units_movement_here < path.length - 1) {
					var selected_unit_i = 0;
					while (selected_unit_i < selected_units.length) {
						if (units_per_id[selected_units[selected_unit_i]]["movement_points"] < path.length - 1) {
							selected_units.splice(selected_unit_i, 1);
						} else {
							selected_unit_i++;
						}
					}
				}
				makeMove(selected_units, tile_selected, path.length - 1);
			}
			units_moving_images_div.innerHTML = "";
			selected_units_div.innerHTML = "";
			
			selected_units = [];
			mapRespondToMouse(-1);
			ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);
		} else if (tile_selected !== -1) {
			// So this is the tile being clicked on and no shift/ctrl or units selected.
			var selectable_armies = {};
			console.log(tile_selected);
			for (var army_on_tile_i = 0; army_on_tile_i < armies_per_tile[tile_selected].length; army_on_tile_i++) {
				const army_here = armies_per_tile[tile_selected][army_on_tile_i];
				
				if (units_template_data[armies_per_id[army_here]["unit_type"]]["Movement"] === 0) {
					continue;
				}

				if (players_countries[armies_per_id[armies_per_tile[tile_selected][army_on_tile_i]]["owner"]] === account) {
					const units_in_army = armies_per_id[army_here]["unit_ids"];
					var movement_levels_in_army = [];
					
					selectable_armies[army_here] = {};
					
					for (var unit_id_i = 0; unit_id_i < units_in_army.length; unit_id_i++) {
						const movement_points_here = units_per_id[units_in_army[unit_id_i]]["movement_points"];
						if (selectable_armies[army_here][movement_points_here] === undefined) {
							selectable_armies[army_here][movement_points_here] = [];
						}
						selectable_armies[army_here][movement_points_here].push(units_in_army[unit_id_i]);
					} 					
					
				}
			}
			console.log(selectable_armies);
			if (Object.keys(selectable_armies).length) {
				// This is probably the most batshit insane way to do this... but it works
					
	
			//	var new_window_html = "<p><b>Select Units</b></p>";
				
				
			//	var send_in_data_function_code = "var unit_groups = []; var amounts = [];";
			//	var fix_to_max_function_code = "";
			//	
			//	for (var selectable_army in selectable_armies) {
			//		for (var unit_movement_points in selectable_armies[selectable_army]) {
			//		
			//			new_window_html += `<div style="display: flex; text-align: center; justify-content: center; align-items: center;"><image src="static/games/${game_folder}/units/${armies_per_id[selectable_army]["owner"]}/${armies_per_id[selectable_army]["unit_type"]}.png"><h4>(MOV: ${unit_movement_points})</h4><input type="number" id="${selectable_army}_amount_${unit_movement_points}" name="quantity" value="0" min="0" max="${selectable_armies[selectable_army][unit_movement_points].length}" onchange=fixToMax()><label>  / ${selectable_armies[selectable_army][unit_movement_points].length}</label></div><br>`;
			//			const ele = `ele_${selectable_army}_amount_${unit_movement_points}`;
			//			fix_to_max_function_code += `const ${ele} = document.getElementById("${selectable_army}_amount_${unit_movement_points}"); value_here = parseInt(${ele}.value); if (value_here > parseInt(${ele}.max)) { ${ele}.value = parseInt(${ele}.max) } else if (value_here < parseInt(${ele}.min)) { ${ele}.value = parseInt(${ele}.min) }`;
			//			
			//			send_in_data_function_code += `unit_groups.push([]);`
			//			for (var unit_id_i = 0; unit_id_i < selectable_armies[selectable_army][unit_movement_points].length; unit_id_i++) {
			//				send_in_data_function_code += `unit_groups[unit_groups.length - 1].push(${selectable_armies[selectable_army][unit_movement_points][unit_id_i]});`
			//			}
			//			send_in_data_function_code += `amounts.push(document.getElementById("${selectable_army}_amount_${unit_movement_points}").value);`
			//		}
			//		
					

			//	}
				
			//	new_window_html += `<button onclick="sendInData();">Confirm</button><script>var rect_here = document.body.getBoundingClientRect(); window.resizeTo(400, rect_here.height + rect_here.top + 150);var value_here; function fixToMax() {  `;
			//	new_window_html += `${fix_to_max_function_code}} function sendInData() {${send_in_data_function_code} window.opener.selectPartOfEachArmy(unit_groups, amounts)}</script>`;
			//	
			//	unit_select_window = window.open("about:blank", "Select Units", `width=200,height=${60 * selectable_armies.length + 40},menubar=no,statusbar=no,left=100,top=100,toolbar=no,titlebar=no,resizable=no,location=no`); 
			//	unit_select_window.document.write(new_window_html);

			//	if (!unit_select_window) {  
			//		alert("Pop-ups are blocked! These are required for this game to function :(. Please unblock them.");  
			//	}
			//	unit_select_window.document.close();
				units_selected_div_open = true;
				units_selected_section.style.display = "flex";
				select_units_section.innerHTML = "";	
				unit_groups_on_select_interface = [];
				unit_selection_options = [];
				for (var selectable_army in selectable_armies) {
					for (var unit_movement_points in selectable_armies[selectable_army]) {
						unit_groups_on_select_interface.push(selectable_armies[selectable_army][unit_movement_points]);
					
						const new_army_selection_panel_div = document.createElement("div");
						const new_army_selection_number_input = document.createElement("input");
	
						const select_max_of_unit_type_button = document.createElement("button");

						new_army_selection_panel_div.classList.add("armycasselectionpanel");
	
						const new_army_selection_image = drawUnitSprite(army_id=-1, owner=armies_per_id[selectable_army]["owner"], unit_type=armies_per_id[selectable_army]["unit_type"], count=selectable_armies[selectable_army][unit_movement_points].length);		

						new_army_selection_number_input.style.position = "relative";
						new_army_selection_number_input.style.left = "10px";

						new_army_selection_image.style.left = "5px";
						new_army_selection_image.style.top = "0px";
		
						new_army_selection_number_input.type = "number";
						new_army_selection_number_input.max = `${selectable_armies[selectable_army][unit_movement_points].length}`;	
						new_army_selection_number_input.min = "0";
						new_army_selection_number_input.value = "0";

						new_army_selection_number_input.style.width = "30px";
						new_army_selection_number_input.style.height = "15px";
		
						new_army_selection_number_input.classList.add("getpointerevents");
						select_max_of_unit_type_button.classList.add("getpointerevents");
			
						unit_selection_options.push(new_army_selection_number_input);		
						select_max_of_unit_type_button.innerText = "Max";
						select_max_of_unit_type_button.style.position = "relative";
						select_max_of_unit_type_button.style.left = "30px"; 
						select_max_of_unit_type_button.style.width = "40px";
						select_max_of_unit_type_button.style.height = "20px";
   						
						const related_unit_selection_option = unit_selection_options.length - 1;					
	
						select_max_of_unit_type_button.onclick = function() {
							const related_option = unit_selection_options[related_unit_selection_option];
							related_option.value = parseInt(related_option.max);	
						}

						
						new_army_selection_number_input.onchange = function() {
							var our_value = parseInt(this.value);
							const the_max = parseInt(this.max);
							
							if (our_value > the_max) {
								our_value = the_max;
							}
							if (our_value < 0) {
								our_value = 0;
							}
								
							this.value = our_value;	
						}
						
						new_army_selection_panel_div.appendChild(new_army_selection_image);
						new_army_selection_panel_div.appendChild(new_army_selection_number_input);
						new_army_selection_panel_div.appendChild(select_max_of_unit_type_button);
						select_units_section.appendChild(new_army_selection_panel_div);
					}	
				}
			
				if (unit_selection_options.length) {
					// So last one
					const bounding_rect_at_bottom = (unit_selection_options[unit_selection_options.length - 1].getBoundingClientRect());
					const bounding_rect_at_top = units_selected_section.getBoundingClientRect();
					units_selected_section.style.height = `${(bounding_rect_at_bottom.bottom - bounding_rect_at_top.top) + 45}px`;
				} 
			}
		}
	});
	
	mini_map.onmousedown = function() { scroll_mini_map = true; };
	
	mini_map.onmousemove = (e) => {
		if (scroll_mini_map) {			
			const mini_map_rect = mini_map.getBoundingClientRect();
		
			var relative_click_x_pos = (e.clientX - mini_map_rect.left) - map_location_box_width/2;
			var relative_click_y_pos = (e.clientY - mini_map_rect.top) - map_location_box_height/2;
			
		//	console.log(relative_click_x_pos);
		//	console.log(relative_click_y_pos);
			if (relative_click_x_pos < 0) {
				relatve_click_x_pos = 0;
			} else if (relative_click_x_pos + Math.floor(map_location_box_width/2) > mini_map_rect.width) {
				relative_click_x_pos = mini_map_rect.width - Math.floor(map_location_box_width)/2;
			}
			if (relative_click_y_pos < 0) {
				relatve_click_y_pos = 0;	
			} else if (relative_click_y_pos + Math.floor(map_location_box_height/2) > mini_map_rect.height) {
				relative_click_y_pos = mini_map_rect.height - Math.floor(map_location_box_height/2);
			}
			if (game_rules["worldwrap"]) {
				game_div.scrollLeft = map_size[0] + (relative_click_x_pos / map_minimap_scale); 
			} else {
				game_div.scrollLeft = relative_click_x_pos / map_minimap_scale; 
			}
			game_div.scrollTop = relative_click_y_pos / map_minimap_scale;
		}
	};

	current_turn = data.current_turn;
	
	// We may need to have options at some points for having multiple countries for one player
	is_current_turn = (account == players_countries[current_turn["for"]]);

	countries_current_purchases = data.countries_current_purchases;
	countries_current_purchases_placement = data.countries_current_purchases_placement;
	current_round = data.current_round;
	current_round_text.innerText = `Round: ${current_round}`;	
	

	console.log(unit_data_images_temp);	
	for (var image_index_i = 0; image_index_i < unit_data_images_temp.length; image_index_i++) {
		await unit_data_images_temp[image_index_i];
		console.log(unit_data_images_temp[image_index_i].width);
	}
	console.log(unit_images);	
	// So anything past this point will have all unit images loaded

	refreshTurnSection(); // We actually do need this here since these screens can display unit images
	// TODO setting for disabling anonymous battles
	current_battle_open = data.current_ongoing_battle;
	if (current_battle_open !== -1) {
		openBattle(current_battle_open, battles[current_battle_open]);
	}
	if (players_countries[data.select_casualty_panel_open] === account) {
		battleSelectCasualties(current_battle_open, data.select_casualty_panel_amount, battles[current_battle_open]["round"] % 2);
	}
	initializeMinimap();

	minimap_holder_div.style.scale = map_minimap_scale;
	minimap_holder_div.style.backgroundColor = "#000000";
	minimap_holder_div.style.removeProperty("display");
	mapRespondToMouse(-1);
	
	if (game_rules["worldwrap"]) {
		game_div.scrollLeft = map_size[0];
	}
}

function getCollisionWithTiles(click_x, click_y) {
	const tiles = tiles_section.children;
	
	for (i = 0; i < tiles.length; i += 1) {
		const tile_id = parseInt(tiles[i].id);
		
		const tile_image = tile_images[tile_id];
		
		const tile_x = parseInt(tiles[i].style.left);
		const tile_y = parseInt(tiles[i].style.top);
		
		if (click_x < tile_x || click_y < tile_y) {
			continue;
		}
		if (click_x > tile_x + tile_image.width || click_y > tile_y + tile_image.height) {
			continue;
		}
		
		const x_pos = click_x - tile_x;
		const y_pos = click_y - tile_y;
		
		if (tile_image.data[4 * (x_pos + (y_pos * tile_image.width)) + 3] === 0) {
			continue;
		}
		return tile_id;
	}
	return -1;
}
function getCollisionWithUnits(click_x, click_y) {
	if (game_rules["worldwrap"]) {
		click_x %= map_size[0];
	}

	for (var army_id in armies_per_id) {
		const army_data = armies_per_id[army_id];
		
		const unit_image = unit_images[army_data.unit_type];
		
		if (!unit_image) {
		    continue;
		}
		
		const army_rect = army_divs[army_id].getBoundingClientRect();
		var army_x = parseInt(army_rect.left);
		var army_y = parseInt(army_rect.top);
		
		army_x = (game_div.scrollLeft + (army_x - 5)) % map_size[0];
		army_y = (game_div.scrollTop + (army_y - 65));
	
		if (click_x < army_x || click_y < army_y) {
			continue;
		}
		if (click_x > army_x + unit_image.width || click_y > army_y + unit_image.height) {
			continue;
		}

		const x_pos = click_x - army_x;
		const y_pos = click_y - army_y;
		
		if (unit_image.data[4 * (x_pos + (y_pos * unit_image.width)) + 3] === 0) {
			continue;
		}
		return army_id;
	}
	return -1;
}

function getArmyMaxMovement(units) {
	if (units.length == 0) { // This really should never be the case anyways though
		return 0;
	}
	var max_movement = units_per_id[units[0]]["movement_points"];
	for (var i = 1; i < units.length; i++) {
		const movement_val = units_per_id[units[i]]["movement_points"];
		if (max_movement < movement_val) {
			max_movement = movement_val;
		}
	}
	return max_movement;
}
function getArmyLowestMovement(units) {
	if (units.length == 0) { // This really should never be the case anyways though
		return 0;
	}
	var min_movement = units_per_id[units[0]]["movement_points"];
	for (var i = 1; i < units.length; i++) {
		const movement_val = units_per_id[units[i]]["movement_points"];
		if (min_movement > movement_val) {
			min_movement = movement_val;
		}
	}
	return min_movement;
}

function mapRespondToMouse(e) {
	var click_x;
	var click_y;
	
	// We gotta have mouse_x_pos_on_interface to hold correct so replace specifics
	if (holding_down_on_interface > 0) {
		const game_div_bounding_rect = game_div.getBoundingClientRect();
	
		const this_interface = [0, battle_holder_div, casualty_selection_div, units_selected_section, unit_production_panel, unit_place_panel][holding_down_on_interface];
		
		const this_interface_bounding_rect = this_interface.getBoundingClientRect();
		const this_interface_scale = parseFloat(this_interface.style.scale);

		click_x = current_mouse_x - mouse_x_pos_on_interface;	
		click_y = current_mouse_y - mouse_y_pos_on_interface;

		const new_interface_pos_x = Math.max(Math.min(click_x, (game_div_bounding_rect.left + game_div_bounding_rect.width) - this_interface_bounding_rect.width), game_div_bounding_rect.left);
		const new_interface_pos_y = Math.max(Math.min(click_y, (game_div_bounding_rect.top + game_div_bounding_rect.height) - this_interface_bounding_rect.height), game_div_bounding_rect.top);
	
		this_interface.style.left = `${new_interface_pos_x - (this_interface_bounding_rect.width/2 * (1 - this_interface_scale))}px`;
		this_interface.style.top = `${new_interface_pos_y - (this_interface_bounding_rect.height/2 * (1 - this_interface_scale))}px`;
//		console.log(new_battle_pos_x);
		if (e != -1) {
			current_mouse_x = e.pageX;
			current_mouse_y = e.pageY;
		}
		return;
	}
	if (e === -1) {
		click_x = game_div.scrollLeft + (current_mouse_x - 5);
		click_y = game_div.scrollTop + (current_mouse_y - 65);
	} else {
		current_mouse_x = e.pageX;
		current_mouse_y = e.pageY;
		click_x = game_div.scrollLeft + (e.pageX - 5);
		click_y = game_div.scrollTop + (e.pageY - 65);
	}
	
	if (click_x < 0 || click_y < 0) {
		return;
	}
	if (selected_units.length) {
		selected_units_div.style.left = `${current_mouse_x}px`;
		selected_units_div.style.top = `${current_mouse_y}px`;
		selected_units_div.style.display = "flex";
	} else {
		selected_units_div.style.display = "none";
	}
	var got_collision = false;
	
	const mouse_touching_army = getCollisionWithUnits(click_x, click_y);
	if (mouse_touching_army != -1) {
		got_collision = true;
		if (is_current_turn && current_turn["for"] == armies_per_id[mouse_touching_army]["owner"] && (current_turn["type"] == "combat" || current_turn["type"] == "non-combat")) {
			if (units_template_data[armies_per_id[mouse_touching_army]["unit_type"]]["Movement"] > 0) {
				army_divs[mouse_touching_army].children[0].src = hovered_unit_images[armies_per_id[mouse_touching_army]["owner"]][armies_per_id[mouse_touching_army]["unit_type"]];
				if (game_rules["worldwrap"]) {
					army_divs_l[mouse_touching_army].children[0].src = hovered_unit_images[armies_per_id[mouse_touching_army]["owner"]][armies_per_id[mouse_touching_army]["unit_type"]];
					army_divs_r[mouse_touching_army].children[0].src = hovered_unit_images[armies_per_id[mouse_touching_army]["owner"]][armies_per_id[mouse_touching_army]["unit_type"]];
				}
			}
		}
		unit_info_div.style.display = "flex";
		
		const unit_type_name = armies_per_id[mouse_touching_army]["unit_type"];
		unit_label_text.innerText = unit_type_name;
		
		unit_icon_image.innerHTML = "";
		
		const unit_image_for_icon = new Image();
		unit_image_for_icon.src = `static/games/${game_folder}/units/${armies_per_id[mouse_touching_army]["owner"]}/${unit_type_name}.png`;
//		unit_image_for_icon.width = 45;
		unit_image_for_icon.height = 30;
		
		unit_icon_image.appendChild(unit_image_for_icon);
		
		unit_current_owner_text.innerText = armies_per_id[mouse_touching_army]["owner"];
		unit_current_owner_flag.innerHTML = "";
		unit_current_owner_flag.appendChild(country_flag_images[armies_per_id[mouse_touching_army]["owner"]]);
	
		const min_army_movement = getArmyLowestMovement(armies_per_id[mouse_touching_army]["unit_ids"]);
		const max_army_movement = getArmyMaxMovement(armies_per_id[mouse_touching_army]["unit_ids"]);
		var movement_text_here;
		if (min_army_movement === max_army_movement) {
			movement_text_here = min_army_movement;
		} else {
			movement_text_here = `${min_army_movement} - ${max_army_movement}`;
		}
		
		unit_stats_text.innerText = `(${units_template_data[unit_type_name]["Attack"]} ATT, ${units_template_data[unit_type_name]["Defense"]} DEF, ${armies_per_id[mouse_touching_army]["hitpoints"]}/${units_template_data[unit_type_name]["HitPoints"]} HIT, ${movement_text_here}/${units_template_data[unit_type_name]["Movement"]} MOV)`;


		if (units_template_data[armies_per_id[mouse_touching_army]["unit_type"]]["Infrastructure"]) {
			unit_stats_text.innerText += " Is Infrastructure";
		}
		// ${armies_per_id[mouse_touching_army]["movement_points"]}/ 
		// Movement points are not stored in the army since individual units have that trait. Perhaps average movement points or min movement points. Either way though does not give the full picture and could be misleading.

		
		tile_info_div.style.display = "none";
		tile_move_div.style.display = "none";
	}
//	const selected_armies = [];
//	for (var unit_id = 0; unit_id < selected_units.length; unit_id++) {
//		selected_armies.push(units_per_id[selected_units[unit_id]]["army"]);
//	}
//
	for (var army_id in armies_per_id) {	
	    var unhovered_unit_source = `static/games/${game_folder}/units/${armies_per_id[army_id]["owner"]}/${armies_per_id[army_id]["unit_type"]}.png`;	
	    const image_source = army_images[army_id].src;
	    const image_source_clipped = image_source.substring(image_source.length - (unhovered_unit_source.length), image_source.length);
//		if (selected_armies.indexOf(army_id) === -1 && army_id != mouse_touching_army && image_source_clipped != unhovered_unit_source) {
		if (army_id != mouse_touching_army && image_source_clipped != unhovered_unit_source) { // There is no such thing as a selected army, since as soon as the unit is picked up, the army isn't selected'
			army_divs[army_id].children[0].src = unhovered_unit_source;
		
			if (game_rules["worldwrap"]) {	
				army_divs_l[army_id].children[0].src = unhovered_unit_source;
				army_divs_r[army_id].children[0].src = unhovered_unit_source;
			}
		} 
//		else if (selected_armies.indexOf(army_id) !== -1 && army_images[army_id].src != hovered_unit_images[armies_per_id[army_id].unit_type]) {
//			army_images[army_id].src = hovered_unit_images[armies_per_id[army_id].unit_type];
//		} 
		// No longer using this
	}
	if (got_collision) {
		return;
	}
	const tiles = tiles_section.children;
	
	var got_any = false;
	const tile_id = getCollisionWithTiles(click_x, click_y);
	if (tile_id != -1) {
		if (selected_units.length && units_per_id[selected_units[0]]["location"] != tile_id) {
			unit_moving_movement_range.style.display = "flex";
			tile_move_to_text.style.display = "flex";
			tile_move_cost_text.style.display = "flex";
//			tile_move_unit_left_text.style.display = "flex";
		
			// DRAW ARROW

			ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);
			const start_tile = units_per_id[selected_units[0]]["location"];
			const end_tile = tile_id;
			
			const path = aStarSearch(start_tile, end_tile);
			
			var error_in_path = "none";
			tile_move_possible_error.style.display = "none";
			
			const selected_units_movement_here = getArmyLowestMovement(selected_units);
			const selected_units_max_movement_here = getArmyMaxMovement(selected_units);
			
			if (selected_units_movement_here < path.length - 1) {
				if (selected_units_max_movement_here >=  path.length - 1) {
					tile_move_possible_error.innerText = "Warning: Only some selected units can do this!";
					tile_move_possible_error.style.color = "#FFFF00";
					error_in_path = "warning";
				} else {
					tile_move_possible_error.innerText = "Error: Not enough movement points!";
					tile_move_possible_error.style.color = "#FF0F00";
					error_in_path = "error";
				}
				tile_move_possible_error.style.display = "flex";
			}
			for (var path_i = 0; path_i < path.length; path_i++) {
				if (diplomacy[current_turn["for"]][tile_owners[path[path_i]]] === "WAR" && current_turn["type"] === "non-combat") {
					tile_move_possible_error.innerText = "Error: Cannot attack in Non-Combat Move!";
					tile_move_possible_error.style.color = "#FF0F00";
					error_in_path = "error";
					tile_move_possible_error.style.display = "flex";
					break;
				}
			}
			if (path.length != 0) {
				var sides = 1;
				if (game_rules["worldwrap"]) {
					sides = 3;
				}
				for (var side = 0; side < sides; side++) {
					for (var i = 0; i < path.length - 1; i++) {
						const this_scaling = game_canvas.width / game_canvas.clientWidth;
						
						const start_x = this_scaling * ((side * map_size[0]) + centers[path[i]][0] - game_div.scrollLeft);
						const start_y = this_scaling * (centers[path[i]][1] - game_div.scrollTop);
						const end_x = this_scaling * (centers[path[i + 1]][0] - game_div.scrollLeft);
						const end_y = this_scaling * (centers[path[i + 1]][1] - game_div.scrollTop);						

						ctx.lineWidth = 5;
						ctx.strokeStyle = "red";
						
						ctx.beginPath();
						ctx.moveTo(start_x, start_y);
						ctx.lineTo(end_x, end_y);
						ctx.stroke();
						if (i == path.length - 2) {
							const theta = Math.atan2(end_y - start_y, end_x - start_x);
						
							const edge_length = 10;
							const x1 = end_x - edge_length * Math.cos(theta - Math.PI / 4);
							const y1 = end_y - edge_length * Math.sin(theta - Math.PI / 4);

							const x2 = end_x - edge_length * Math.cos(theta + Math.PI / 4);
							const y2 = end_y - edge_length * Math.sin(theta + Math.PI / 4);
										
							ctx.moveTo(end_x, end_y);

							if (error_in_path === "error") {
							
								const x3 = end_x - edge_length * Math.cos(theta - Math.PI * 3/4);
								const y3 = end_y - edge_length * Math.sin(theta - Math.PI * 3/4);

								const x4 = end_x - edge_length * Math.cos(theta + Math.PI * 3/4);
								const y4 = end_y - edge_length * Math.sin(theta + Math.PI * 3/4);
								
								ctx.lineTo(x1, y1);
								ctx.moveTo(end_x, end_y);
								ctx.lineTo(x2, y2);
								ctx.moveTo(end_x, end_y);
								ctx.lineTo(x3, y3);
								ctx.moveTo(end_x, end_y);
								ctx.lineTo(x4, y4);
								ctx.closePath();
								ctx.stroke();
								
								ctx.fillStyle = "red";
							} else {
								// Draw Arrow		
								ctx.lineTo(x1, y1);
								ctx.lineTo(x2, y2);
								ctx.lineTo(end_x, end_y);

								ctx.closePath();
								ctx.stroke();
								if (error_in_path === "warning") {
									ctx.fillStyle = "yellow";
								} else {
									ctx.fillStyle = "red";
								}
								ctx.fill();
							}
						}
					}
				}
			}
					
			tile_move_div.style.display = "flex";

			tile_move_to_text.innerText = "to " + tile_names[tile_id];
			tile_move_cost_text.innerText = "Movement Cost: " + (path.length - 1);
			
//			tile_move_unit_left_text.innerText = "Min-Movement Left: " + (selected_units_movement_here - (path.length - 1)) + "/" + 1; // will need to be adjusted when we do multiple units
			
			tile_info_div.style.display = "none";
			unit_info_div.style.display = "none";
			
			
		} else {
			if (selected_units.length) {
				ctx.clearRect(0, 0, game_canvas.width, game_canvas.height);
				tile_move_div.style.display = "flex";
				units_moving_images_div.style.display = "flex";
				unit_moving_movement_range.style.display = "flex";
				tile_move_to_text.style.display = "none";
				tile_move_cost_text.style.display = "none";
//				tile_move_unit_left_text.style.display = "none";
				tile_move_possible_error.style.display = "none";
				
				unit_info_div.style.display = "none";
				tile_info_div.style.display = "none";
				tile_value_div.style.display = "none";
				tile_current_owner_div.style.display = "none";
			} else {
			
				tile_info_div.style.display = "flex";

				tile_hovered_text.innerText = tile_names[tile_id];
				tile_value_text.innerText = tile_data[tile_id]["value"];
			
				if (capitals[tile_id] !== undefined) {
					tile_value_text.innerText += ` |  Capital of ${capitals[tile_id]}`;
				}

				tile_current_owner_text.innerText = tile_owners[tile_id];

				tile_current_owner_flag.innerHTML = "";
				tile_current_owner_flag.appendChild(country_flag_images[tile_owners[tile_id]]);
				
				tile_value_div.style.display = "flex";
				tile_current_owner_div.style.display = "flex";
				tile_info_div.style.display = "flex";
				unit_info_div.style.display = "none";
				tile_move_div.style.display = "none";
			}
		}
		const min_army_movement = getArmyLowestMovement(selected_units);
		const max_army_movement = getArmyMaxMovement(selected_units);
		var movement_text_here;
		if (min_army_movement == max_army_movement) {
			movement_text_here = `Movement Available: ${min_army_movement}`;
		} else {
			movement_text_here = `Movement Available: ${min_army_movement} - ${max_army_movement}`;
		}
		unit_moving_movement_range.innerText = movement_text_here;
		got_any = true;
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
	const minimap_width = parseInt(minimap.style.width);
	const minimap_height = parseInt(minimap.style.height);
	
	// Minimap must have correct dimensions.
	map_minimap_scale = (right_bar.offsetWidth * 0.75)/Math.max(map_size[0], map_size[1]);
	// Main constraint is width of interface div. assuming maps won't be so vertically large that they exceed the height but not the width.
	
	mini_map.style.width = `${Math.round(map_size[0] * map_minimap_scale)}px`;
	mini_map.style.height = `${Math.round(map_size[1] * map_minimap_scale)}px`;
	
	map_location_box_width = game_div.offsetWidth * map_minimap_scale;
	map_location_box_height = game_div.offsetHeight * map_minimap_scale;
	
	map_location_box_1.style.width = `${map_location_box_width}px`;
	map_location_box_1.style.height = `${map_location_box_height}px`;

	map_location_box_1.style.left = "0px";
	map_location_box_1.style.top = "0px";
	
	game_div.onscroll = function(){
		if (game_rules["worldwrap"]) {
			if (game_div.scrollLeft < map_size[0] * 0.5) {
				game_div.scrollLeft += map_size[0];
			} else if (game_div.scrollLeft > map_size[0] * 1.5) {
				game_div.scrollLeft -= map_size[0];
			}
		}
		const left_pos = Math.ceil((game_div.scrollLeft % map_size[0])  * map_minimap_scale);
		map_location_box_1.style.left = `${left_pos}px`;
		map_location_box_1.style.top = `${Math.ceil((game_div.scrollTop % map_size[1]) * map_minimap_scale)}px`;
	
		if (game_rules["worldwrap"] && left_pos + map_location_box_width > parseInt(minimap.style.width)) {
			map_location_box_2.style.removeProperty("display");
			map_location_box_2.style.left = `${-(parseInt(minimap.style.width) - (left_pos + map_location_box_width)) - map_location_box_width}px`;
			
			map_location_box_2.style.top = map_location_box_1.style.top;
			map_location_box_2.style.height = map_location_box_1.style.height;
			map_location_box_2.style.width = map_location_box_1.style.width;
		} else {
			if (map_location_box_2.style.display !== "none") {
				map_location_box_2.style.display = "none";
			}
		}
	};

	minimap_holder_div.style.scale = map_minimap_scale;

	game_div.onscroll();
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

function createTileGradient(image, color_1, color_2, direct_data=-1) {	
	// Needs to be run a low amount. Computationally the most expensive operation.
	var temp_canvas = document.createElement("canvas");
	var temp_drawer = temp_canvas.getContext("2d");
	
	console.log("DOING GRADIENT");
	var canvas_image;
	
	if (direct_data !== -1) {
		canvas_image = direct_data;
		temp_canvas.width = canvas_image.width;
		temp_canvas.height = canvas_image.height;
	} else {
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
	}
	
	// console.log(color);
	// console.log(canvas_image);
	var image_data = canvas_image.data;
	
	for (l = 0; l < image_data.length; l+= 4) {
		if (image_data[l + 3] != 0) {
			const top = (l/4) % canvas_image.width;
			const left = Math.floor((l/4)/canvas_image.width);
			const pixel_factor_1 = (1 + Math.sin((left + top)/10))/2;
//			const pixel_factor_1 = (l/4)/(canvas_image.width * canvas_image.height);
//			console.log(pixel_factor_1);
			const pixel_factor_2 = 1 - pixel_factor_1;
			image_data[l] = parseInt(pixel_factor_1 * color_1[0] + pixel_factor_2 * color_2[0]);
			image_data[l + 1] = parseInt(pixel_factor_1 * color_1[1] + pixel_factor_2 * color_2[1]);
			image_data[l + 2] = parseInt(pixel_factor_1 * color_1[2] + pixel_factor_2 * color_2[2]);			
		}
		// Don't need to worry about transparency for now at least
	}
	
	// console.log(image_data);
	// console.log(canvas_image);
	// console.log(temp_canvas);
	temp_drawer.putImageData(canvas_image, 0, 0);
	
	return temp_canvas.toDataURL();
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

function drawUnitSprite(army_id=-1, owner=-1, unit_type=-1, count=-1) {
	if (army_id !== -1) { // So this way this function can be called with either just the army_id or the actual info 
		unit_type = armies_per_id[army_id]["unit_type"];
		owner = armies_per_id[army_id]["owner"];
		count = armies_per_id[army_id]["unit_ids"].length;
	}
	console.log(unit_type);
	const new_unit_battle_div = document.createElement("div");
	const new_unit_battle_image = document.createElement("img");
	const new_unit_battle_count_text = document.createElement("h5");
			
	new_unit_battle_div.classList.add("unitsbattlediv");
			
	new_unit_battle_image.src = `static/games/${game_folder}/units/${owner}/${unit_type}.png`;
	
	new_unit_battle_count_text.style.position = "absolute";
	new_unit_battle_count_text.style.left = `${unit_images[unit_type].width/2}px`;
	new_unit_battle_count_text.style.top = `${(unit_images[unit_type].height/2) - 10}px`;
	new_unit_battle_count_text.style.color = "#FFFFFF";
	new_unit_battle_count_text.innerText = count;
			
	new_unit_battle_div.appendChild(new_unit_battle_count_text);
	new_unit_battle_div.appendChild(new_unit_battle_image);		
	
	return new_unit_battle_div;
}
