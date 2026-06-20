from lexer import lexer, Token

class Parser():
	def __init__(self, tokens, token_contents, token_positions):
		self.current_token_index = 0;
		self.tokens = tokens;
		self.token_contents = token_contents;
		
		self.token_positions = token_positions; # Mostly for errors.

	def expectToken(self, token):
		current_token = self.tokens[self.current_token_index];
		if (current_token != token):
			error_position = self.token_positions[self.current_token_index];
			raise Exception(f"SYNTAX ERROR on line {error_position}. Expected token: {token}, instead got '{self.token_contents[self.current_token_index]}' with type {current_token}");
		self.current_token_index += 1;

	def raiseException(self, text):
		# For easy/consistent error formatting
		current_token = self.tokens[self.current_token_index];
		error_position = self.token_positions[self.current_token_index];
		
		raise Exception(f"SYNTAX ERROR on line {error_position}. Expected {text}, instead got '{self.token_contents[self.current_token_index]}' with type {current_token}");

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
			self.parseValue();
		elif (current_token == Token.VAR):
			self.parseContent();
			self.parseParenSection();
		elif (current_token == Token.LPAREN):
			self.parseParenSection();
		elif (current_token == Token.LBRACE):
			self.parseBraceSection();
		else:
			self.raiseException("Start of Content");		

	def parseSetValue(self):
		'''
			setvalue -> VAR SET value
		'''
		self.expectToken(Token.VAR);	
		self.expectToken(Token.SET);	
		self.parseValue();

	def parseBraceSection(self):
		'''
			bracesection -> LBRACE content RBRACE 
		'''
		self.expectToken(Token.LBRACE);
		self.parseContent();
		self.expectToken(Token.RBRACE);

	def parseParenSection(self):
		'''
			parensection -> LPAREN structuredcontent RPAREN
		'''
		self.expectToken(Token.LPAREN);
		self.parseStructuredContent();
		self.expectToken(Token.RPAREN);
	
	def parseStructuredContent(self):
		'''
			structuredcontent -> content parensection 
			structuredcontent -> bracesection structuredcontent
			structuredcontent ->
		'''
		current_token = self.tokens[self.current_token_index];
		if (current_token == Token.VAR or current_token == Token.LPAREN):
			self.parseContent();
			self.parseParenSection();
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
		if len(self.tokens) <= self.current_token_index: # Equivalent to EOF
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
			self.expectToken(current_token);
	
	def parseCollection(self):
		'''
			collection -> LBRACK value nextvalue RBRACK
		'''
		self.expectToken(Token.LBRACK);
		self.parseValue();
		self.parseNextValue();
		self.expectToken(Token.RBRACK);
	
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
		self.parseIf();
		self.expectToken(Token.ARROW);
		self.parseThen();
		self.expectToken(Token.DOLLAR);
	
	def parseIf(self):
		'''
			if -> checkvalue nextcheck
		'''
		self.parseCheckValue();
		self.parseNextCheck();

	def parseCheckValue(self):
		'''
			checkvalue -> UNDERSCORE 
			checkvalue -> LPAREN checkvalue RPAREN
			checkvalue -> value equivalence value
		'''
		current_token = self.tokens[self.current_token_index];
		
		if (current_token == Token.UNDERSCORE):
			self.expectToken(Token.UNDERSCORE);
		elif (current_token == Token.LPAREN):
			self.expectToken(Token.LPAREN);
			self.parseCheckValue();
			self.expectToken(Token.RPAREN);
		else:
			self.parseValue();
			self.parseEquivalence();
			self.parseValue();
			self.parseNextValue();

	def parseNextCheck(self):
		'''
			nextcheck -> connector checkvalue nextcheck
			nextcheck -> 
		'''			
		current_token = self.tokens[self.current_token_index];
		
		if (current_token == Token.AND or current_token == Token.OR):
			self.parseConnector();
			self.parseCheckValue();
			self.parseNextCheck();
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
			self.expectToken(Token.VAR);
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
			self.expectToken(Token.VAR);
			self.parseNextVar();
	def parseNextModify(self):
		'''
			nextmodify -> COMMA VAR modify value nextmodify
			nextmodify ->
		'''
		current_token = self.tokens[self.current_token_index];

		if (current_token == Token.COMMA):
			self.expectToken(Token.COMMA);
			self.expectToken(Token.VAR);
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
			self.expectToken(current_token);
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
		else:
			self.raiseException("EQUAL");

# TODO find how data will be stored. Parser should do most of it (rules should be converted to a command list that is quickly relatively executed whenever).

if __name__ == "__main__":
	code_to_lex = "";
	with open("test.rat", 'r') as code_file:
		code_to_lex = (code_file.read());

	tokens, token_contents, token_positions = lexer(code_to_lex);

	parser = Parser(tokens, token_contents, token_positions);
	parser.parse();
