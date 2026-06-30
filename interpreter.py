from lexer import lexer, Token 
from parser import Parser
import sqlite3

def processRules(rules, element, where="GENERAL"):
	for rule in rules:
		element = processRule(rule, element, where=where);
	return element;

def processConditions(element, conditions, set_condition_index = 0, end_on_paren=False, get_output=True):
	#print(f"NEW CALL: {conditions}");
	condition_index = set_condition_index;
	until_terminator_hit = 0;
	while condition_index < len(conditions):
		#print(f"encountering: {conditions[condition_index]}");
		if (conditions[condition_index] == Token.LPAREN):
			paren_debt = 1;
			start_point = condition_index;

			final_index = condition_index + 1;
			while paren_debt > 0:
				if (conditions[final_index] == Token.LPAREN):
					paren_debt += 1;
				elif (conditions[final_index] == Token.RPAREN):
					paren_debt -= 1;
				final_index += 1;
			final_index -= 1;
			
			if get_output:
				result = processConditions(element, conditions[start_point + 1:final_index].copy());
			else:
				result = False;
			if end_on_paren:
				return result, start_point, final_index;
			else:
				conditions = conditions[:start_point] + conditions[final_index + 1:];
				conditions.insert(start_point, result);
			until_terminator_hit += 1;
		elif (conditions[condition_index] in [Token.AND, Token.OR]):
			stopping_point = condition_index;
			until_terminator_hit -= 1;			 
			#print(f"currently now: {conditions}, with {conditions[condition_index]}");
			condition_index += 1;
			#print(until_terminator_hit);
			already_evaled = False;
			#print(f"Conditions are premptively: {conditions} with {conditions[stopping_point]} and {conditions[condition_index]}");	
				
			ending_early = False;
			if (conditions[stopping_point] == Token.AND and not conditions[until_terminator_hit]):
				result = False;
				ending_early = True;
			elif (conditions[stopping_point] == Token.OR and conditions[until_terminator_hit]):
				result = True;
				ending_early = True;
			else:
				if (conditions[condition_index] == Token.LPAREN):
					result, start, final = processConditions(element, conditions, set_condition_index=condition_index, end_on_paren=True);
				
					conditions = conditions[:start] + conditions[final + 1:];
					conditions.insert(start, result);
					already_evaled = True;

				if already_evaled:
					result = conditions[condition_index]; 
				else:
					result = processConditions(element, [conditions[condition_index]]);
			if ending_early:
				if (conditions[condition_index] == Token.LPAREN):
					result, start, final = processConditions(element, conditions, set_condition_index=condition_index, end_on_paren=True, get_output=False);
				
					conditions = conditions[:start] + conditions[final + 1:];
					conditions.insert(start, result);


			conditions = conditions[:until_terminator_hit] + conditions[condition_index:];
			conditions.insert(until_terminator_hit, result);
			#print(f"Conditions are now: {conditions}");	
		else:
			condition = conditions[condition_index];
			
			if condition == Token.UNDERSCORE:
				conditions[condition_index] = True;
			else:
				vars_to_check = [];
				possible_values = [];
				equality_type = False;
				
				##print(f"BeFORE this: {conditions}");
				for obj in condition:
					if obj not in [Token.EQUALEQUAL, Token.GREATER, Token.GREATEREQUAL, Token.LESSEQUAL, Token.LESS, Token.NOTEQUAL]:
						if (not equality_type):
							vars_to_check.append(obj);
						else:
							possible_values.append(obj);
					else:
						equality_type = obj;
				
				##print(f"Vars to check: {vars_to_check}, {possible_values}");
				passes = True;
				if equality_type == Token.EQUALEQUAL:
					# We will interpret this as meaning that each var is a possible value.
					for var in vars_to_check:
						if element[var] not in possible_values:
							##print("FAILING");
							passes = False;
							break;
				elif equality_type == Token.NOTEQUAL:
					for var in vars_to_check:
						if element[var] in possible_values:
							passes = False;
							break;
				else:
					# Some code duplication but technically faster than checking equality_type every time for O(n^2). Probably shouldn't be worrying about this though considering its python anyways.
					if equality_type == Token.GREATER:
						for var in vars_to_check:
							for possible_value in possible_values:
								if not element[var] > possible_value:
									passes = False;
									break;
					elif equality_type == Token.GREATEREQUAL:
						for var in vars_to_check:
							for possible_value in possible_values:
								if not element[var] >= possible_value:
									passes = False;
									break;
					elif equality_type == Token.LESS:
						for var in vars_to_check:
							for possible_value in possible_values:
								if not element[var] < possible_value:
									passes = False;
									break;
					elif equality_type == Token.LESSEQUAL:
						for var in vars_to_check:
							for possible_value in possible_values:
								if not element[var] <= possible_value:
									passes = False;
									break;
				#print(passes);
				conditions[condition_index] = passes;	
				##print(conditions);
				until_terminator_hit += 1;
		condition_index += 1;
	#print(f"END: {conditions}");
	return conditions[0];

def processRule(rule, element, where="GENERAL"):
	#print(f"RULE: {rule}");
	conditions = rule[2];
	passes_conditions = processConditions(element, conditions.copy());

	if passes_conditions:
		effects = rule[3];

		for effect in effects:
			modifier = effect[-2];
			end_value = effect[-1];
			set_vars = effect[:-2];

			if modifier == Token.EQUAL:
				for var in set_vars:
					element[var] = end_value;
			else:
				for var in set_vars:
					if var not in element:
						modifier_symbol = {Token.PEQUAL: "+=", Token.MEQUAL: "*=", Token.SEQUAL: "-=", Token.DEQUAL: "/=", Token.MODEQUAL: "%="}[modifier];
						raise Exception(f"PROCESSING ERROR: Attempting to modify non-existent value for rule in {where}. Attempting to modify {var} by {modifier_symbol} {end_value}");
					else: # TODO got add error conditions and other ways this could work
						if modifier == Token.PEQUAL:
							element[var] += end_value;
						elif modifier == Token.SEQUAL:
							element[var] -= end_value;
						elif modifier == Token.MEQUAL:
							element[var] *= end_value;
						elif modifier == Token.DEQUAL:
							element[var] /= end_value;
						elif modifier == Token.MODEQUAL:
							element[var] %= end_value;
	return element;

def joinElements(init_element, next_element):
	# Possible warning if next_element has an element init_element doesn't have?

	for key in next_element[1].keys():
		if key not in init_element:
			raise Exception(f"PROCESSING ERROR: var '{key}' not initially set in INIT");
		init_element[key] = next_element[1][key];
	next_element = {};
	
	# Removing quotes is done here.
	for key in init_element.keys():
		value = init_element[key];
		if type(value) == str and len(value) > 0 and value[0] == '"':
			init_element[key] = value[1:-1];

	return init_element;

def convertRuleToSQL(table, rule):
	if_conditions = rule[2];
	actions = rule[3];
	
	# Where actions is empty

	where_section = "";
	set_section = "";

	set_options = {
		Token.PEQUAL: "+",
		Token.SEQUAL: "-",
		Token.MEQUAL: "*",
		Token.DEQUAL: "/",
		Token.MODEQUAL: "+",
	};
	compare_options = {
		Token.EQUALEQUAL: "=",
		Token.GREATEREQUAL: ">=",
		Token.LESSEQUAL: "<=",
		Token.GREATER: ">",
		Token.LESS: "<",
		Token.NOTEQUAL: "!=",
		Token.RPAREN: ")",
		Token.LPAREN: "(",
		Token.AND: "AND",
		Token.OR: "OR",
	};

	if if_conditions == [Token.UNDERSCORE]:
		where_section = "True";
	else:
		for item in if_conditions:
			if type(item) == list:
				for this_item in item:
					if this_item in compare_options:
						where_section += compare_options[this_item ];
					else:
						where_section += this_item;
			elif item in compare_options:
				where_section += compare_options[item];
			else:
				where_section += item;

	for action in actions:
		if (action[1] == Token.EQUAL):
			set_section += f"{action[0]} = {action[2]},";
		else:
			set_section += f"{action[0]} = {action[0]} {set_options[action[1]]}  {action[2]},";
	set_section = set_section[:-1];

	sql_command = f"UPDATE {table} SET {set_section} WHERE {where_section}";
	return sql_command;	
	
class CodeBase:
	def __init__(self, init, rules, tree, game_id="rats"):
		print(init);
		#print(rules);

		self.init = init[1];
		#print(self.rules);
		self.generic_element = processRules(self.init, {}, where="INIT");
		
		from random import randint
		self.game_id = f"a{randint(0, 9)}{randint(0, 9)}";

		game_parameters = "";
		for parameter in self.generic_element.keys():
			game_parameters += f"{parameter}, ";
		game_parameters = game_parameters[:-2];
		cursor.execute(f"CREATE TABLE {self.game_id}({game_parameters})");
		
		init_elements = [];
		for element in tree:
			init_elements.append(joinElements(self.generic_element.copy(), element).values());
		
		question_marks = f"{'?,' * len(self.generic_element.keys())}"[:-1];
		cursor.executemany(f"INSERT INTO {self.game_id} VALUES({question_marks})", init_elements);

		# We need to convert rules to some SQL equivalent
		rule_i = 0;
		self.rules = [];
		rules = rules[1];
		print(rules);
		while (rule_i < len(rules)):
			self.rules.append(convertRuleToSQL(self.game_id, rules[rule_i])); 
			print(self.rules[rule_i]);
			rule_i += 1;

	# In order to apply a rule after things have been initially set.
	def parseRuleForAll(self, rule):
		parse_single_rule = True;
		if type(rule) == list and len(rule) > 0 and rule[0] == "LIST":
			parse_single_rule = False; # Parse rule(s) instead
		
		element_id = 0;
		while element_id < len(self.tree):
			if parse_single_rule:
				self.tree[element_id] = processRule(rule, element);
			else:
				self.tree[element_id] = processRules(rules, element);
			element_id += 1;
	
	def addElements(self, init, rules, tree, is_init=True):
		self.init += init;
		self.rules += rules;
		question_marks = f"{'?,' * len(self.generic_element.keys())}"[:-1];
		print(tree);

		init_elements = [];
		for element in tree:
			init_elements.append(tuple(joinElements(self.generic_element.copy(), element).values()));
		
		print(f"init elements: {init_elements}");
		cursor.executemany(f'INSERT INTO {self.game_id} VALUES({question_marks})', init_elements);
		connection.commit();

	def processWithRules(self):
		# Will be called after initial loading
		# Sort of like a submit button for changes.
		for rule in self.rules:
			cursor.execute(rule);
		connection.commit();

connection = sqlite3.connect("GameData.db");
cursor = connection.cursor();

if __name__ == "__main__":
	code_to_lex = "";
	with open("init", 'r') as code_file:
		code_to_lex = (code_file.read());

	parser = Parser(*lexer(code_to_lex));
	parser.parse();
	#print(f"PARSER RULES: {parser.rules}");
	code_base = CodeBase(parser.init, parser.rules, parser.formatted_tree);

	# Would instead go for every file in game directory.
	code_to_lex = "";
	with open("other_file", 'r') as code_file:
		code_to_lex = (code_file.read());

	parser = Parser(*lexer(code_to_lex));
	parser.parse();
	code_base.addElements(parser.init, parser.rules, parser.formatted_tree);

	code_base.processWithRules();	
