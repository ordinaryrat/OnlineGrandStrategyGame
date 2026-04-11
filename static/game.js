async function loadGame(game_id) {
	console.log("Load Game called");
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
	
	// data.folder --> folder where game info is held
	// data.positions --> list containing positions of each tile
	// We might (will) need tile names
	
	// console.log(data.map_size);
	
	game_div.style.width = `${data.map_size[0]}px`;
	game_div.style.height = `${data.map_size[1]}px`;
	game_div.style.position = "absolute";
	game_div.style.backgroundColor = data.background_color;
	
	
	const tile_positions = data.positions;
	tile_images = new Array(data.positions.length);
	const tile_owners = data.owners;
	const colors = data.colors;
	for (i = 0; i < tile_positions.length; i++) {
		const this_tile = new Image();
		const [x, y] = tile_positions[i];
		var tile_color = colors[tile_owners[i]];
		console.log(`From here: tilecolor: ${tile_color}`);
		const id = i;
		
		this_tile.onload = function() {
			const tile_image = document.createElement("img");
			var tile_data;
			[tile_data, tile_image.src] = getDataTileColor(this_tile, tile_color);
			
			tile_image.style.left = `${x}px`;
			tile_image.style.top = `${y}px`;
			tile_image.style.position = "absolute";
			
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
	relief_image.style.zIndex = "1";
	relief_image.classList.add("ignorepointerevents");
	game_div.appendChild(relief_image);
	
	game_div.addEventListener('click', (e) => {	
		const clickX = (e.pageX - 20);
		const clickY = (e.pageY - 80);
		
		// Should go through other panels first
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
			
			if (tile_owners[tile_id]) {
				tile_owners[tile_id] = 0;
			} else {
				tile_owners[tile_id] = 1;
			}
			tile_color = colors[tile_owners[tile_id]];
			var response = getDataTileColor(tile_image, tile_color);
			tiles[i].src = response[1];
			break;
		}
		
		
	});
}

function getDataTileColor(image, color) {	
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
	
	for (l = 0; l < image_data.length; l+= 4) {
		if (image_data[l + 3] != 0) {
			image_data[l] = color[0];
			image_data[l + 1] = color[1];
			image_data[l + 2] = color[2];			
		}
		// Don't need to worry about transparency for now at least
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