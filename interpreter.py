from lexer import lexer, Token 
from parser import Parser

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
		init_element[key] = next_element[1][key];
	next_element = {};
	return init_element;

class CodeBase:
	def __init__(self, init, rules, tree):
		#print(init);
		#print(rules);

		self.init = init[1];
		self.rules = rules[1];
		#print(self.rules);
		self.generic_element = processRules(self.init, {}, where="INIT");
		
		self.tree = [];

		for element in tree:
			self.tree.append(processRules(self.rules, joinElements(self.generic_element.copy(), element)));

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

if __name__ == "__main__":
	code_to_lex = "";
	with open("testdev.rat", 'r') as code_file:
		code_to_lex = (code_file.read());

	parser = Parser(*lexer(code_to_lex));
	parser.parse();
	#print(f"PARSER RULES: {parser.rules}");
	code_base = CodeBase(parser.init, parser.rules, parser.formatted_tree);

	#print(code_base.tree);
