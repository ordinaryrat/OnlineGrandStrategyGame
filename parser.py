from lexer import lexer, Token

# Use runner python file which stores current code contents also initializes and updates.

class Parser():
	def __init__(self, tokens, token_contents, token_positions):
		self.current_token_index = 0;
		self.tokens = tokens;
		self.token_contents = token_contents;
		
		self.token_positions = token_positions; # Mostly for errors.

		# Final Results
		self.init = [];
		self.rules = [];
		
		self.formatted_tree = [];
		self.converted_rules = {};

		# Intermediaries
		self.currently_adding_to = "GENERAL";
		self.currently_built_tree = {};

		self.current_pair = [];
		
		self.current_context = [];

		self.expanding_set = 0;
		self.current_set_value = []; # Used for lists/rules

		# Stored as:
		# Lists: ["LIST", list_contents]
		# Rules: ["RULE", rule_section (0, 1 for if, then), if_contents, then_contents]


		self.current_to_append = [];

	def expectToken(self, token):
		current_token = self.tokens[self.current_token_index];
		if (current_token != token):
			error_position = self.token_positions[self.current_token_index];
			raise Exception(f"SYNTAX ERROR on line {error_position}. Expected token: {token}, instead got '{self.token_contents[self.current_token_index]}' with type {current_token}");
		self.current_token_index += 1;
		return self.token_contents[self.current_token_index - 1], current_token;

	def raiseException(self, text):
		# For easy/consistent error formatting
		current_token = self.tokens[self.current_token_index];
		error_position = self.token_positions[self.current_token_index];
		
		raise Exception(f"SYNTAX ERROR on line {error_position}. Expected {text}, instead got '{self.token_contents[self.current_token_index]}' with type {current_token}");

	def addVal(self, current_value, current_token):
		if current_token == Token.NUMBER:
			if '.' in current_value:
				current_value = float(current_value);
			else:
				current_value = int(current_value);
		elif current_token == Token.BOOL:
			current_value = True if current_value == "True" else False;
		elif current_value == Token.NULL:
			current_value = None;
		
		if (self.expanding_set):
			current_set = self.current_set_value[self.expanding_set - 1];
			if (current_set[0] == "RULE"):
				self.current_set_value[self.expanding_set - 1][2 + current_set[1]][-1].append(current_value);
			else:
				self.current_set_value[self.expanding_set - 1][1].append(current_value);
		else:
			if (self.currently_adding_to == "GENERAL"):
				self.current_pair.append(current_value);
			elif (self.currently_adding_to == "INIT"):
				self.init = current_value;
			elif (self.currently_adding_to == "RULES"):
				self.rules = current_value;
			elif (self.currently_adding_to == "CONTEXT"):
				self.current_pair.append(current_value);

	def combineContext(self, onto):
		current_dictionary_value = self.current_context[-1];
		for context_index in range(len(self.current_context)):
			this_context = self.current_context[-1 - context_index] if context_index < len(self.current_context) - 1 else self.currently_built_tree;
			for key in current_dictionary_value.keys():
				this_context[key] = current_dictionary_value[key];
			current_dictionary_value = this_context;
		return current_dictionary_value;
	def parse(self):
		''' 
			START -> nextsection
		'''
		self.parseNextSection();

	def parseSection(self):
		'''
			section -> INIT set value 
			section -> RULES set value 
			section -> ELEMENTS set value 
			section -> VAR set value parensection 
			section -> bracesection 
		'''
		current_token = self.tokens[self.current_token_index];
		
		if (current_token in [Token.INIT, Token.RULES, Token.ELEMENTS]):
			self.expectToken(current_token);
			self.expectToken(Token.SET);
			
			if (current_token == Token.INIT):
				self.currently_adding_to = "INIT";
			elif (current_token == Token.RULES):
				self.currently_adding_to = "RULES";
			else:
				self.currently_adding_to = "GENERAL";
			
			self.parseCollection();
		elif (current_token == Token.VAR):
			self.currently_adding_to = "CONTEXT";
			self.current_context.append({});
			self.parseContent();
			self.currently_adding_to = "GENERAL";
			self.parseParenSection();
			self.current_context.pop(-1);
			self.parseNextSection();
		elif (current_token == Token.LPAREN):
			self.parseParenSection();
			self.parseNextSection();
		elif (current_token == Token.LBRACE):
			self.parseBraceSection();
			self.parseNextSection();
		else:
			self.raiseException("Start of Content");		

	def parseSetValue(self):
		'''
			setvalue -> VAR SET value
		'''
		self.expectToken(Token.VAR);
		self.current_pair = [self.token_contents[self.current_token_index - 1]];

		self.expectToken(Token.SET);	
		self.parseValue();
		
		if (self.currently_adding_to == "GENERAL"):
			self.currently_built_tree[self.current_pair[0]] = self.current_pair[1];
		elif (self.currently_adding_to == "CONTEXT"):
			self.current_context[-1][self.current_pair[0]] = self.current_pair[1];

	def parseBraceSection(self):
		'''
			bracesection -> LBRACE content RBRACE 
		'''
		self.expectToken(Token.LBRACE);
		self.parseContent();
		self.expectToken(Token.RBRACE);
		
		if (len(self.current_context) > 0):
			self.formatted_tree.append(self.combineContext(self.currently_built_tree));
		else:
			self.formatted_tree.append(self.currently_built_tree);
		self.currently_built_tree = {};

	def parseParenSection(self):
		'''
			parensection -> LPAREN structuredcontent RPAREN
		'''
		self.expectToken(Token.LPAREN);
		self.parseStructuredContent();
		self.expectToken(Token.RPAREN);
	
	def parseStructuredContent(self):
		'''
			structuredcontent -> content parensection nextsection 
			structuredcontent -> bracesection structuredcontent
			structuredcontent ->
		'''
		current_token = self.tokens[self.current_token_index];
		if (current_token == Token.VAR):
			self.currently_adding_to = "CONTEXT";
			self.current_context.append({});
			self.parseContent();
			self.currently_adding_to = "GENERAL";
			self.parseParenSection();
			self.current_context.pop(-1);
			self.parseNextSection();
		elif (current_token == Token.LPAREN):
			self.parseParenSection();
			self.parseNextSection();
		elif (current_token == Token.LBRACE):
			self.parseBraceSection();
			self.parseStructuredContent();
		elif (current_token == Token.RPAREN):
			return;
		else:
			self.raiseException("Start/End of Structured Content (Variable, Brance)");		

	def parseContent(self):
		'''
			content -> setvalue morecontent
			content -> 
		'''
		self.parseSetValue();
		self.parseMoreContent();

	def parseMoreContent(self):
		'''
			morecontent -> COMMA setvalue morecontent
			morecontent -> 
		'''
		current_token = self.tokens[self.current_token_index];
		if (current_token == Token.COMMA): 
			self.expectToken(Token.COMMA);
			self.parseSetValue();
			self.parseMoreContent();
		else:
			return;

	def parseNextSection(self):
		'''
			nextsection -> section nextsection
			nextsection -> 
		'''
		if self.tokens[self.current_token_index] in [Token.EOF, Token.RPAREN]: 
		   return;
		else:
			self.parseSection();
			self.parseNextSection();
	
	def parseValue(self):
		'''
			value -> collection
			value -> NUMBER
			value -> STRING 
			value -> BOOL
			value -> rule
			value -> VAR 
			value -> NULL 
		'''

		current_token = self.tokens[self.current_token_index];

		if (current_token == Token.LBRACK):
			self.parseCollection();
		elif (current_token == Token.DOLLAR):
			self.parseRule();
		elif (current_token in [Token.NUMBER, Token.STRING, Token.BOOL, Token.VAR, Token.NULL]):
			current_value = self.token_contents[self.current_token_index];
			self.addVal(current_value, current_token);
			
			self.expectToken(current_token);
	
	def parseCollection(self):
		'''
			collection -> LBRACK value nextvalue RBRACK
		'''
		self.current_set_value.append(["LIST", []]);
		self.expanding_set += 1;

		self.expectToken(Token.LBRACK);
		self.parseValue();
		self.parseNextValue();
		self.expectToken(Token.RBRACK);
		
		self.expanding_set -= 1; 
		if (self.expanding_set == 0):
			if (self.currently_adding_to == "GENERAL"):
				self.current_pair.append(self.current_set_value[0]);
			elif (self.currently_adding_to == "INIT"):
				self.init = self.current_set_value[0];
			elif (self.currently_adding_to == "RULES"):
				self.rules = self.current_set_value[0];
		else:
			current_set = self.current_set_value[self.expanding_set - 1]; 
			if (current_set[0] == "RULE"):
				self.current_set_value[self.expanding_set - 1][2 + current_set[1]][-1].append(self.current_set_value[-1]);
			else:
				self.current_set_value[self.expanding_set - 1][1].append(self.current_set_value[-1]);
		self.current_set_value.pop(-1);
	
	def parseNextValue(self):
		'''
			nextvalue -> COMMA value nextvalue
			nextvalue ->
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token == Token.COMMA):
			self.expectToken(Token.COMMA);
			self.parseValue();
			self.parseNextValue();
		else:
			return;
	
	def parseRule(self):
		'''
			rule -> DOLLAR if ARROW then DOLLAR
		'''
		self.expectToken(Token.DOLLAR);
		self.current_set_value.append(["RULE", 0, [], []]);
		self.expanding_set += 1;

		self.parseIf();
		self.expectToken(Token.ARROW);
		self.current_set_value[-1][1] = 1;
		
		self.parseThen();

		self.expectToken(Token.DOLLAR);

		self.expanding_set -= 1;
		if (self.expanding_set == 0):
			self.current_pair.append(self.current_set_value[0]);
		else:
			current_set = self.current_set_value[self.expanding_set - 1]; 
			if (current_set[0] == "RULE"):
				self.current_set_value[self.expanding_set - 1][2 + current_set[1]][-1].append(self.current_set_value[-1]);
			else:
				self.current_set_value[self.expanding_set - 1][1].append(self.current_set_value[-1]);

		self.current_set_value.pop(-1);	

	def parseIf(self):
		'''
			if -> checkvalue nextcheck
		'''
		current_token = self.tokens[self.current_token_index];
		
		if (current_token != Token.UNDERSCORE and current_token != Token.LPAREN):
			self.current_set_value[-1][2].append([]);	
		self.parseCheckValue();
		self.parseNextCheck();

	def parseCheckValue(self):
		'''
			checkvalue -> UNDERSCORE 
			checkvalue -> LPAREN checkvalue RPAREN nextcheck
			checkvalue -> value equivalence value nextcheck
		'''
		current_token = self.tokens[self.current_token_index];
		
		if (current_token == Token.UNDERSCORE):
			self.expectToken(Token.UNDERSCORE);
		elif (current_token == Token.LPAREN):
			self.expectToken(Token.LPAREN);
			self.current_set_value[-1][2].append(Token.LPAREN);
			self.current_set_value[-1][2].append([]);
			self.parseCheckValue();
			self.expectToken(Token.RPAREN);
			self.current_set_value[-1][2].append(Token.RPAREN);
			self.parseNextCheck();
		else:
			self.parseValue();
			self.parseNextValue();
			self.parseEquivalence();
			self.parseValue();
			self.parseNextCheck();

	def parseNextCheck(self):
		'''
			nextcheck -> connector checkvalue nextcheck
			nextcheck -> 
		'''			
		current_token = self.tokens[self.current_token_index];
		
		if (current_token == Token.AND or current_token == Token.OR):	
			self.current_set_value[-1][2].append(current_token);
			self.current_set_value[-1][2].append([]);

			self.parseConnector();
			self.parseCheckValue();
		else:
			return;

	def parseConnector(self):
		'''
			connector -> AND
			connector -> OR
		'''
		current_token = self.tokens[self.current_token_index];
		
		if (current_token == Token.AND or current_token == Token.OR):
			self.expectToken(current_token);
		else:
			self.raiseException("AND/OR");

	def parseThen(self):
		'''
			then -> VAR nextvar modify value nextmodify
			then -> UNDERSCORE
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token == Token.UNDERSCORE):
			self.expectToken(Token.UNDERSCORE);
		else:
			self.current_set_value[-1][-1].append([]);
			self.addVal(*self.expectToken(Token.VAR));
			
			self.parseNextVar();
			self.parseModify();
			self.parseValue();
			self.parseNextModify();
	
	def parseNextVar(self):
		'''
			nextvar -> COMMA VAR nextvar
			nextvar ->
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token == Token.COMMA):
			self.expectToken(Token.COMMA);
			self.addVal(*self.expectToken(Token.VAR));
			self.parseNextVar();

	def parseNextModify(self):
		'''
			nextmodify -> SEMICOLON VAR nextvar modify value nextmodify
			nextmodify ->
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token == Token.SEMICOLON):
			self.expectToken(Token.SEMICOLON);
			self.current_set_value[-1][-1].append([]);

			current_token = self.tokens[self.current_token_index];
			if (current_token == Token.DOLLAR):
				# Just so semicolons can be used at last element.
				return;

			self.addVal(*self.expectToken(Token.VAR));
			
			self.parseNextVar();
			self.parseModify();
			self.parseValue();
			self.parseNextModify();
	
	def parseEquivalence(self):
		'''
			equivalence -> EQUALEQUAL
			equivalence -> GREATEREQUAL 
			equivalence -> LESSEQUAL 
			equivalence -> NOTEQUAL
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token in [Token.EQUALEQUAL, Token.GREATEREQUAL, Token.LESSEQUAL, Token.NOTEQUAL, Token.GREATER, Token.LESS]):
			self.current_set_value[-1][2][-1].append(self.expectToken(current_token)[1]);
		else:
			self.raiseException("EQUIVALENCE");
	
	def parseModify(self):
		'''
			modify -> EQUAL 
			modify -> PEQUAL 
			modify -> SEQUAL 
			modify -> MEQUAL 
			modify -> DEQUAL 
			modify -> MODEQUAL 
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token in [Token.EQUAL, Token.PEQUAL, Token.SEQUAL, Token.MEQUAL, Token.DEQUAL, Token.MODEQUAL]):
			self.expectToken(current_token);
			self.current_set_value[-1][-1][-1].append(current_token);
		else:
			self.raiseException("EQUAL");

if __name__ == "__main__":
	code_to_lex = "";
	with open("testdev.rat", 'r') as code_file:
		code_to_lex = (code_file.read());

	tokens, token_contents, token_positions = lexer(code_to_lex);
	parser = Parser(tokens, token_contents, token_positions);
	parser.parse();

	print(f"Init: {parser.init}");
	print(f"Rules: {parser.rules}");
	print(f"Tree: {parser.formatted_tree}");
	print(f"Converted Rules: {parser.converted_rules}");
